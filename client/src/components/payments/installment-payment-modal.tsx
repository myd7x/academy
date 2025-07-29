import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { PAYMENT_METHODS } from "@/lib/constants";
import { apiRequest } from "@/lib/queryClient";
import { CalendarDays, Plus, Trash2 } from "lucide-react";

const installmentSchema = z.object({
  playerId: z.string().min(1, "Player is required"),
  subscriptionFee: z.string().min(1, "Total amount is required"),
  paymentMethod: z.enum(['cash', 'visa', 'bank_transfer']),
  installments: z.array(z.object({
    amount: z.string().min(1, "Amount is required"),
    dueDate: z.string().min(1, "Due date is required"),
  })).min(1, "At least one installment is required"),
});

type InstallmentFormData = z.infer<typeof installmentSchema>;

interface InstallmentPaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playerId?: string;
  playerName?: string;
}

export default function InstallmentPaymentModal({
  open,
  onOpenChange,
  playerId,
  playerName
}: InstallmentPaymentModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [installmentCount, setInstallmentCount] = useState(2);

  const form = useForm<InstallmentFormData>({
    resolver: zodResolver(installmentSchema),
    defaultValues: {
      playerId: playerId || "",
      subscriptionFee: "",
      paymentMethod: "cash",
      installments: [
        { amount: "", dueDate: "" },
        { amount: "", dueDate: "" }
      ]
    }
  });

  const createInstallmentPayment = useMutation({
    mutationFn: async (data: InstallmentFormData) => {
      const totalAmount = parseFloat(data.subscriptionFee);
      const installmentsData = data.installments.map((inst, index) => ({
        installmentNumber: index + 1,
        amount: inst.amount,
        dueDate: inst.dueDate,
        status: 'pending'
      }));

      // Create the main payment record with installments
      const response = await fetch(`/api/payments`, {
        method: "POST",
        body: JSON.stringify({
          playerId: data.playerId,
          subscriptionFee: data.subscriptionFee,
          amountPaid: "0", // No initial payment
          remainingBalance: data.subscriptionFee,
          paymentMethod: data.paymentMethod,
          paymentStatus: 'pending',
          description: `Installment payment plan (${data.installments.length} installments)`,
          installments: installmentsData
        }),
        headers: {
          "Content-Type": "application/json",
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to create payment');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/players"] });
      toast({
        title: "Success",
        description: "Installment payment plan created successfully",
      });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create installment payment",
        variant: "destructive",
      });
    },
  });

  const addInstallment = () => {
    const currentInstallments = form.getValues("installments");
    form.setValue("installments", [
      ...currentInstallments,
      { amount: "", dueDate: "" }
    ]);
    setInstallmentCount(installmentCount + 1);
  };

  const removeInstallment = (index: number) => {
    const currentInstallments = form.getValues("installments");
    if (currentInstallments.length > 1) {
      form.setValue("installments", currentInstallments.filter((_, i) => i !== index));
      setInstallmentCount(installmentCount - 1);
    }
  };

  const distributeEvenly = () => {
    const totalAmount = parseFloat(form.getValues("subscriptionFee") || "0");
    const installments = form.getValues("installments");
    
    if (totalAmount > 0 && installments.length > 0) {
      const amountPerInstallment = (totalAmount / installments.length).toFixed(2);
      const updatedInstallments = installments.map(inst => ({
        ...inst,
        amount: amountPerInstallment
      }));
      form.setValue("installments", updatedInstallments);
    }
  };

  const onSubmit = (data: InstallmentFormData) => {
    // Validate total amounts match
    const totalAmount = parseFloat(data.subscriptionFee);
    const installmentTotal = data.installments.reduce((sum, inst) => sum + parseFloat(inst.amount || "0"), 0);
    
    if (Math.abs(totalAmount - installmentTotal) > 0.01) {
      toast({
        title: "Error",
        description: "Total installment amounts must equal the subscription fee",
        variant: "destructive",
      });
      return;
    }

    createInstallmentPayment.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Installment Payment Plan</DialogTitle>
          {playerName && (
            <p className="text-sm text-gray-600">for {playerName}</p>
          )}
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Payment Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="subscriptionFee"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total Subscription Fee ($) *</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.01" 
                        min="0"
                        placeholder="0.00" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="paymentMethod"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Method *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select method" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(PAYMENT_METHODS).map(([key, method]) => (
                          <SelectItem key={key} value={key}>
                            {method.icon} {method.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Installment Configuration */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Installment Schedule</h3>
                <div className="space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={distributeEvenly}
                  >
                    Distribute Evenly
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addInstallment}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Installment
                  </Button>
                </div>
              </div>

              <div className="space-y-3">
                {form.watch("installments").map((_, index) => (
                  <div key={index} className="flex items-end space-x-3 p-4 border rounded-lg">
                    <div className="flex-1">
                      <Label>Installment #{index + 1} Amount ($)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        {...form.register(`installments.${index}.amount`)}
                      />
                      {form.formState.errors.installments?.[index]?.amount && (
                        <p className="text-sm text-red-600 mt-1">
                          {form.formState.errors.installments[index]?.amount?.message}
                        </p>
                      )}
                    </div>
                    <div className="flex-1">
                      <Label>Due Date</Label>
                      <Input
                        type="date"
                        {...form.register(`installments.${index}.dueDate`)}
                      />
                      {form.formState.errors.installments?.[index]?.dueDate && (
                        <p className="text-sm text-red-600 mt-1">
                          {form.formState.errors.installments[index]?.dueDate?.message}
                        </p>
                      )}
                    </div>
                    {form.watch("installments").length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeInstallment(index)}
                        className="text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Summary */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium mb-2">Payment Summary</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Total Amount:</span>
                  <span>${form.watch("subscriptionFee") || "0.00"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Number of Installments:</span>
                  <span>{form.watch("installments").length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Installment Total:</span>
                  <span>${form.watch("installments").reduce((sum, inst) => sum + parseFloat(inst.amount || "0"), 0).toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createInstallmentPayment.isPending}
              >
                {createInstallmentPayment.isPending ? "Creating..." : "Create Payment Plan"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}