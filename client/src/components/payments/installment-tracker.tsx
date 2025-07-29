import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Calendar, DollarSign, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { format } from "date-fns";

interface InstallmentTrackerProps {
  paymentId: string;
}

export default function InstallmentTracker({ paymentId }: InstallmentTrackerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: installments, isLoading } = useQuery({
    queryKey: [`/api/payments/${paymentId}/installments`],
    enabled: !!paymentId,
  });

  const markAsPaid = useMutation({
    mutationFn: async (installmentId: string) => {
      const response = await fetch(`/api/installments/${installmentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "completed",
          paidDate: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to mark installment as paid");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/payments/${paymentId}/installments`] });
      queryClient.invalidateQueries({ queryKey: ["/api/payments"] });
      toast({
        title: "Success",
        description: "Installment marked as paid",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update installment",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <Card className="animate-pulse">
        <CardContent className="p-6">
          <div className="h-32 bg-gray-200 rounded"></div>
        </CardContent>
      </Card>
    );
  }

  if (!installments || !Array.isArray(installments) || installments.length === 0) {
    return null;
  }

  const getStatusColor = (status: string, dueDate: string) => {
    if (status === "completed") return "bg-green-100 text-green-800";
    
    const due = new Date(dueDate);
    const today = new Date();
    
    if (due < today) return "bg-red-100 text-red-800"; // Overdue
    if (due.getTime() - today.getTime() <= 7 * 24 * 60 * 60 * 1000) return "bg-yellow-100 text-yellow-800"; // Due soon
    
    return "bg-blue-100 text-blue-800"; // Pending
  };

  const getStatusIcon = (status: string, dueDate: string) => {
    if (status === "completed") return <CheckCircle className="w-4 h-4" />;
    
    const due = new Date(dueDate);
    const today = new Date();
    
    if (due < today) return <AlertCircle className="w-4 h-4" />; // Overdue
    return <Clock className="w-4 h-4" />; // Pending
  };

  const totalAmount = installments.reduce((sum: number, inst: any) => sum + parseFloat(inst.amount), 0);
  const paidAmount = installments
    .filter((inst: any) => inst.status === "completed")
    .reduce((sum: number, inst: any) => sum + parseFloat(inst.amount), 0);
  const remainingAmount = totalAmount - paidAmount;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <DollarSign className="w-5 h-5" />
          <span>Installment Payment Plan</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Summary */}
        <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">${totalAmount.toFixed(2)}</div>
            <div className="text-sm text-gray-600">Total Amount</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">${paidAmount.toFixed(2)}</div>
            <div className="text-sm text-gray-600">Paid</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">${remainingAmount.toFixed(2)}</div>
            <div className="text-sm text-gray-600">Remaining</div>
          </div>
        </div>

        {/* Installment List */}
        <div className="space-y-3">
          {installments.map((installment: any) => (
            <div
              key={installment.id}
              className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
            >
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  {getStatusIcon(installment.status, installment.dueDate)}
                  <span className="font-medium">
                    Installment #{installment.installmentNumber}
                  </span>
                </div>
                <div className="text-2xl font-bold">${installment.amount}</div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">
                      Due: {format(new Date(installment.dueDate), "MMM dd, yyyy")}
                    </span>
                  </div>
                  {installment.paidDate && (
                    <div className="text-sm text-green-600">
                      Paid: {format(new Date(installment.paidDate), "MMM dd, yyyy")}
                    </div>
                  )}
                </div>

                <Badge className={getStatusColor(installment.status, installment.dueDate)}>
                  {installment.status === "completed" ? "Paid" : 
                   new Date(installment.dueDate) < new Date() ? "Overdue" : "Pending"}
                </Badge>

                {installment.status !== "completed" && (
                  <Button
                    size="sm"
                    onClick={() => markAsPaid.mutate(installment.id)}
                    disabled={markAsPaid.isPending}
                  >
                    {markAsPaid.isPending ? "Processing..." : "Mark as Paid"}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Progress Bar */}
        <div className="mt-6">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Payment Progress</span>
            <span>{Math.round((paidAmount / totalAmount) * 100)}% Complete</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(paidAmount / totalAmount) * 100}%` }}
            ></div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}