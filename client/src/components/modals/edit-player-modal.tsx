import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ACTIVITIES } from "@/lib/constants";
import { RefreshCw, Calendar, CreditCard } from "lucide-react";

const editPlayerSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  phoneNumber: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  activity: z.string().min(1, "Activity selection is required"),
  subscriptionDate: z.string().min(1, "Subscription date is required"),
  subscriptionEndDate: z.string().optional(),
  totalSessionsAllowed: z.string().min(1, "Sessions allowed is required"),
  monthlySubscriptionFee: z.string().min(1, "Monthly fee is required"),
  discountPercentage: z.string().optional(),
  subscriptionStatus: z.string(),
  pauseReason: z.string().optional(),
  specialNotes: z.string().optional(),
});

const renewalSchema = z.object({
  subscriptionFee: z.string().min(1, "Subscription fee is required"),
  totalSessionsAllowed: z.string().min(1, "Sessions allowed is required"),
  subscriptionStartDate: z.string().min(1, "Subscription start date is required"),
  subscriptionEndDate: z.string().min(1, "Subscription end date is required"),
  amountPaid: z.string().optional(),
  paymentMethod: z.string(),
  description: z.string().optional(),
}).refine((data) => {
  // This validation will be used to check if payment is sufficient for outstanding balance
  return true;
}, {
  message: "Payment validation will be handled in submission",
});

type EditPlayerForm = z.infer<typeof editPlayerSchema>;
type RenewalForm = z.infer<typeof renewalSchema>;

interface EditPlayerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  player: any;
  defaultTab?: string;
}

export default function EditPlayerModal({ open, onOpenChange, player, defaultTab = "edit" }: EditPlayerModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState(defaultTab);

  const form = useForm<EditPlayerForm>({
    resolver: zodResolver(editPlayerSchema),
    defaultValues: {
      fullName: "",
      dateOfBirth: "",
      phoneNumber: "",
      email: "",
      activity: "",
      subscriptionDate: "",
      subscriptionEndDate: "",
      totalSessionsAllowed: "8",
      monthlySubscriptionFee: "100",
      discountPercentage: "0",
      subscriptionStatus: "active",
      pauseReason: "",
      specialNotes: "",
    },
  });

  const renewalForm = useForm<RenewalForm>({
    resolver: zodResolver(renewalSchema),
    defaultValues: {
      subscriptionFee: "100",
      totalSessionsAllowed: "8",
      amountPaid: "0",
      paymentMethod: "cash",
      description: "Subscription renewal",
    },
  });

  // Update form when player data changes
  useEffect(() => {
    if (player && open) {
      form.reset({
        fullName: player.fullName || "",
        dateOfBirth: player.dateOfBirth || "",
        phoneNumber: player.phoneNumber || "",
        email: player.email || "",
        activity: player.activity || "",
        subscriptionDate: player.subscriptionDate ? new Date(player.subscriptionDate).toISOString().split('T')[0] : "",
        subscriptionEndDate: player.subscriptionEndDate ? new Date(player.subscriptionEndDate).toISOString().split('T')[0] : "",
        totalSessionsAllowed: player.totalSessionsAllowed?.toString() || "8",
        monthlySubscriptionFee: player.monthlySubscriptionFee || "100",
        discountPercentage: player.discountPercentage || "0",
        subscriptionStatus: player.subscriptionStatus || "active",
        pauseReason: player.pauseReason || "",
        specialNotes: player.specialNotes || "",
      });
      
      const today = new Date().toISOString().split('T')[0];
      const oneMonthLater = new Date();
      oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);
      const oneMonthLaterStr = oneMonthLater.toISOString().split('T')[0];
      
      renewalForm.reset({
        subscriptionFee: player.monthlySubscriptionFee || "100",
        totalSessionsAllowed: player.totalSessionsAllowed?.toString() || "8",
        subscriptionStartDate: today,
        subscriptionEndDate: oneMonthLaterStr,
        amountPaid: "0",
        paymentMethod: "cash",
        description: "Subscription renewal",
      });
    }
  }, [player, open, form, renewalForm]);

  const updatePlayerMutation = useMutation({
    mutationFn: async (data: EditPlayerForm) => {
      const updateData = {
        ...data,
        totalSessionsAllowed: parseInt(data.totalSessionsAllowed),
        pausedDate: data.subscriptionStatus === 'paused' ? new Date() : null,
      };

      return apiRequest("PUT", `/api/players/${player.id}`, updateData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/players"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: "Player updated successfully",
      });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const renewSubscriptionMutation = useMutation({
    mutationFn: async (data: RenewalForm) => {
      return apiRequest("POST", `/api/players/${player.id}/renew`, {
        subscriptionFee: data.subscriptionFee,
        totalSessionsAllowed: parseInt(data.totalSessionsAllowed),
        subscriptionStartDate: data.subscriptionStartDate,
        subscriptionEndDate: data.subscriptionEndDate,
        amountPaid: parseFloat(data.amountPaid || "0"),
        paymentMethod: data.paymentMethod,
        description: data.description || "Subscription renewal",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/players"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/payments"] });
      toast({
        title: "Success",
        description: "Subscription renewed successfully",
      });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditPlayerForm) => {
    updatePlayerMutation.mutate(data);
  };

  const onRenewalSubmit = (data: RenewalForm) => {
    // Calculate outstanding balance using UNIVERSAL payment system
    // All payments from any source (initial, additional, renewal) count toward current subscription
    const totalPaidByPlayer = player.payments?.reduce((sum: number, payment: any) => 
      sum + parseFloat(payment.amountPaid || "0"), 0) || 0;
    const currentSubscriptionFee = parseFloat(player.monthlySubscriptionFee || "0");
    const outstandingBalance = Math.max(0, currentSubscriptionFee - totalPaidByPlayer);
    const amountPaid = parseFloat(data.amountPaid || "0");
    
    // Check if there's any outstanding balance and payment is insufficient to cover it
    if (outstandingBalance > 0 && amountPaid < outstandingBalance) {
      toast({
        title: "Outstanding Balance Must Be Paid",
        description: `There is an outstanding balance of $${outstandingBalance.toFixed(2)} from current subscription that must be paid before renewal. Current payment: $${amountPaid.toFixed(2)}`,
        variant: "destructive",
      });
      return;
    }
    
    // All outstanding balance covered, proceed with renewal
    renewSubscriptionMutation.mutate(data);
  };

  const watchedSubscriptionStatus = form.watch("subscriptionStatus");

  if (!player) return null;

  const remainingSessions = player.totalSessionsAllowed - player.sessionsAttended;
  const activity = ACTIVITIES[player.activity as keyof typeof ACTIVITIES];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Player - {player.fullName}</DialogTitle>
          <DialogDescription>
            Update player information, subscription status, and other details.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="edit">Edit Information</TabsTrigger>
            <TabsTrigger value="renew">Renew Subscription</TabsTrigger>
          </TabsList>

          {/* Player Information Overview */}
          <Card className="mt-4">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="text-2xl">{activity?.emoji}</div>
                  <div>
                    <h3 className="font-medium text-gray-900">{player.fullName}</h3>
                    <p className="text-sm text-gray-600">{activity?.label}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Sessions Remaining</p>
                  <p className="text-lg font-bold text-academy-blue">
                    {remainingSessions} / {player.totalSessionsAllowed}
                  </p>
                  <Badge className={
                    player.subscriptionStatus === 'active' 
                      ? 'bg-green-100 text-green-800'
                      : player.subscriptionStatus === 'paused'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }>
                    {player.subscriptionStatus?.replace('_', ' ')}
                  </Badge>
                </div>
              </div>
              {player.renewalDate && (
                <div className="mt-2 flex items-center text-sm text-gray-600">
                  <Calendar className="w-4 h-4 mr-1" />
                  Next renewal: {format(new Date(player.renewalDate), 'MMM dd, yyyy')}
                </div>
              )}
            </CardContent>
          </Card>

          <TabsContent value="edit" className="space-y-6 mt-6">
            <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* Personal Information */}
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-4">
                Personal Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter full name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="dateOfBirth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date of Birth *</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phoneNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input placeholder="+966 5XX XXX XXX" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input 
                          type="email" 
                          placeholder="email@example.com" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Activity Selection */}
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-4">
                Activity Selection
              </h4>
              <FormField
                control={form.control}
                name="activity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Activity</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose an activity" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(ACTIVITIES).map(([key, activity]) => (
                          <SelectItem key={key} value={key}>
                            {activity.emoji} {activity.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Subscription Management */}
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-4">
                Subscription Management
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <FormField
                  control={form.control}
                  name="subscriptionDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subscription Start Date *</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="subscriptionEndDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subscription End Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <FormField
                  control={form.control}
                  name="subscriptionStatus"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subscription Status *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="paused">Paused</SelectItem>
                          <SelectItem value="expired">Expired</SelectItem>
                          <SelectItem value="renewal_due">Renewal Due</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="totalSessionsAllowed"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sessions Allowed *</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="1"
                          placeholder="8" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {watchedSubscriptionStatus === 'paused' && (
                <FormField
                  control={form.control}
                  name="pauseReason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pause Reason</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter reason for pausing subscription" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            {/* Pricing Details */}
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-4">
                Pricing Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="monthlySubscriptionFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Monthly Subscription Fee ($) *</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01" 
                          min="0"
                          placeholder="100.00" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="discountPercentage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Discount (%)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01" 
                          min="0"
                          max="100"
                          placeholder="0" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Special Notes */}
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-4">Additional Information</h4>
              <FormField
                control={form.control}
                name="specialNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Special Notes</FormLabel>
                    <FormControl>
                      <textarea 
                        className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        placeholder="Any special instructions, medical conditions, or notes about this player..."
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-academy-blue hover:bg-academy-blue-light text-white"
                disabled={updatePlayerMutation.isPending}
              >
                {updatePlayerMutation.isPending ? "Updating..." : "Update Player"}
              </Button>
            </div>
          </form>
        </Form>
      </TabsContent>

      <TabsContent value="renew" className="space-y-6 mt-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <RefreshCw className="w-5 h-5 text-academy-blue" />
              <span>Renew Subscription</span>
            </CardTitle>
            <CardDescription>
              Start a new subscription period and reset session counts. This will create a new subscription cycle from today.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...renewalForm}>
              <form onSubmit={renewalForm.handleSubmit(onRenewalSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={renewalForm.control}
                    name="subscriptionFee"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>New Subscription Fee ($) *</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            min="0"
                            placeholder="100.00" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={renewalForm.control}
                    name="totalSessionsAllowed"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Total Sessions Allowed *</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="1"
                            placeholder="8" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={renewalForm.control}
                    name="subscriptionStartDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Subscription Start Date *</FormLabel>
                        <FormControl>
                          <Input 
                            type="date" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={renewalForm.control}
                    name="subscriptionEndDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Subscription End Date *</FormLabel>
                        <FormControl>
                          <Input 
                            type="date" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={renewalForm.control}
                    name="amountPaid"
                    render={({ field }) => {
                      // Universal payment calculation - all payments count toward current subscription
                      const totalPaidByPlayer = player.payments?.reduce((sum: number, payment: any) => 
                        sum + parseFloat(payment.amountPaid || "0"), 0) || 0;
                      const currentSubscriptionFee = parseFloat(player.monthlySubscriptionFee || "0");
                      const outstandingBalance = Math.max(0, currentSubscriptionFee - totalPaidByPlayer);
                      
                      return (
                        <FormItem>
                          <FormLabel className="flex items-center justify-between">
                            <span>Amount Paid Today ($)</span>
                            {outstandingBalance > 0 && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => field.onChange(outstandingBalance.toString())}
                                className="text-xs h-6 px-2"
                              >
                                Pay Balance (${outstandingBalance.toFixed(2)})
                              </Button>
                            )}
                          </FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              min="0"
                              placeholder={outstandingBalance > 0 ? outstandingBalance.toFixed(2) : "0.00"}
                              {...field} 
                            />
                          </FormControl>
                          {outstandingBalance > 0 && (
                            <p className="text-xs text-orange-600">
                              Outstanding balance: ${outstandingBalance.toFixed(2)} - must be paid to proceed
                            </p>
                          )}
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />

                  <FormField
                    control={renewalForm.control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Payment Method *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select payment method" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="cash">Cash</SelectItem>
                            <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                            <SelectItem value="credit_card">Credit Card</SelectItem>
                            <SelectItem value="stc_pay">STC Pay</SelectItem>
                            <SelectItem value="apple_pay">Apple Pay</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={renewalForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Subscription renewal" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Enhanced Payment and Renewal Summary */}
                <div className="space-y-4">
                  {/* Current Payment Status */}
                  <Card className="bg-gray-50">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm flex items-center">
                        <CreditCard className="w-4 h-4 mr-2" />
                        Subscription Payment Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {(() => {
                        // Universal payment system - all payments count toward current subscription
                        const totalPaidByPlayer = player.payments?.reduce((sum: number, payment: any) => 
                          sum + parseFloat(payment.amountPaid || "0"), 0) || 0;
                        const currentSubscriptionFee = parseFloat(player.monthlySubscriptionFee || "0");
                        const outstandingBalance = Math.max(0, currentSubscriptionFee - totalPaidByPlayer);
                        const paymentPercentage = currentSubscriptionFee > 0 ? (totalPaidByPlayer / currentSubscriptionFee) * 100 : 0;
                        
                        return (
                          <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                              <span>Current subscription fee:</span>
                              <span className="font-medium">${currentSubscriptionFee.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span>Total paid (all sources):</span>
                              <span className="font-medium text-green-600">${totalPaidByPlayer.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span>Outstanding balance:</span>
                              <span className={`font-medium ${outstandingBalance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                ${outstandingBalance.toFixed(2)}
                              </span>
                            </div>
                            
                            {/* Payment Progress Bar */}
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className={`h-2 rounded-full ${paymentPercentage >= 100 ? 'bg-green-500' : 'bg-yellow-500'}`}
                                style={{ width: `${Math.min(paymentPercentage, 100)}%` }}
                              />
                            </div>
                            <p className="text-xs text-gray-600">
                              Payment status: {paymentPercentage >= 100 ? 'Fully Paid' : `${paymentPercentage.toFixed(0)}% paid`}
                            </p>
                            
                            {/* Outstanding Balance Warning */}
                            {outstandingBalance > 0 && (
                              <div className="bg-red-50 border border-red-200 p-3 rounded">
                                <p className="text-sm font-medium text-red-800">⚠️ Payment Required</p>
                                <p className="text-xs text-red-600 mt-1">
                                  Outstanding balance of ${outstandingBalance.toFixed(2)} must be paid before renewal can proceed.
                                </p>
                              </div>
                            )}
                            
                            {/* Payment History */}
                            {player.payments && player.payments.length > 0 && (
                              <div className="mt-3">
                                <p className="text-xs font-medium text-gray-700 mb-2">Recent Payments:</p>
                                <div className="space-y-1 max-h-20 overflow-y-auto">
                                  {player.payments.slice(0, 3).map((payment: any, index: number) => (
                                    <div key={index} className="flex justify-between text-xs text-gray-600">
                                      <span>{format(new Date(payment.paymentDate), 'MMM dd')}: {payment.paymentMethod}</span>
                                      <span className="font-medium">${parseFloat(payment.amountPaid).toFixed(2)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </CardContent>
                  </Card>

                  {/* Renewal Summary */}
                  <Card className="bg-blue-50">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm flex items-center">
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Renewal Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-2 text-sm">
                        {/* Current Session Status */}
                        <div className="grid grid-cols-2 gap-4 mb-3">
                          <div className="text-center">
                            <div className="text-lg font-bold text-blue-600">{player.sessionsAttended}</div>
                            <div className="text-xs text-gray-600">Sessions Used</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-blue-600">{remainingSessions}</div>
                            <div className="text-xs text-gray-600">Sessions Left</div>
                          </div>
                        </div>
                        
                        <Separator className="my-3" />
                        
                        {/* After Renewal */}
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span>After renewal - Total sessions:</span>
                            <span className="font-medium text-green-600">
                              {renewalForm.watch('totalSessionsAllowed') || player.totalSessionsAllowed} (Full Reset)
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>New subscription period:</span>
                            <span className="font-medium">
                              {renewalForm.watch('subscriptionStartDate') && renewalForm.watch('subscriptionEndDate') 
                                ? `${format(new Date(renewalForm.watch('subscriptionStartDate')), 'MMM dd')} - ${format(new Date(renewalForm.watch('subscriptionEndDate')), 'MMM dd, yyyy')}`
                                : 'Not set'
                              }
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>New subscription fee:</span>
                            <span className="font-medium">${renewalForm.watch('subscriptionFee') || player.monthlySubscriptionFee}</span>
                          </div>
                          
                          {/* Payment Allocation */}
                          {(() => {
                            // Universal payment system
                            const totalPaidByPlayer = player.payments?.reduce((sum: number, payment: any) => 
                              sum + parseFloat(payment.amountPaid || "0"), 0) || 0;
                            const currentSubscriptionFee = parseFloat(player.monthlySubscriptionFee || "0");
                            const outstandingBalance = Math.max(0, currentSubscriptionFee - totalPaidByPlayer);
                            const currentPayment = parseFloat(renewalForm.watch('amountPaid') || "0");
                            const newSubscriptionFee = parseFloat(renewalForm.watch('subscriptionFee') || player.monthlySubscriptionFee || "0");
                            
                            if (currentPayment > 0) {
                              const paymentForOutstandingBalance = Math.min(currentPayment, outstandingBalance);
                              const paymentForNewSubscription = Math.max(0, currentPayment - outstandingBalance);
                              
                              return (
                                <div className="mt-3 p-3 bg-white rounded border">
                                  <p className="text-xs font-medium text-gray-700 mb-2">Payment Allocation (${currentPayment.toFixed(2)}):</p>
                                  {paymentForOutstandingBalance > 0 && (
                                    <div className="flex justify-between text-xs">
                                      <span>→ Outstanding balance:</span>
                                      <span className="font-medium text-orange-600">${paymentForOutstandingBalance.toFixed(2)}</span>
                                    </div>
                                  )}
                                  {paymentForNewSubscription > 0 && (
                                    <div className="flex justify-between text-xs">
                                      <span>→ New subscription advance:</span>
                                      <span className="font-medium text-green-600">${paymentForNewSubscription.toFixed(2)}</span>
                                    </div>
                                  )}
                                  <div className="flex justify-between text-xs mt-1 pt-1 border-t">
                                    <span>New subscription remaining:</span>
                                    <span className="font-medium">${Math.max(0, newSubscriptionFee - paymentForNewSubscription).toFixed(2)}</span>
                                  </div>
                                </div>
                              );
                            }
                            
                            return null;
                          })()}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="flex justify-end space-x-3 pt-6">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => onOpenChange(false)}
                  >
                    Cancel
                  </Button>
                  {(() => {
                    // Universal payment system for button logic
                    const totalPaidByPlayer = player.payments?.reduce((sum: number, payment: any) => 
                      sum + parseFloat(payment.amountPaid || "0"), 0) || 0;
                    const currentSubscriptionFee = parseFloat(player.monthlySubscriptionFee || "0");
                    const outstandingBalance = Math.max(0, currentSubscriptionFee - totalPaidByPlayer);
                    const currentPayment = parseFloat(renewalForm.watch('amountPaid') || "0");
                    const canRenew = outstandingBalance === 0 || currentPayment >= outstandingBalance;
                    
                    return (
                      <Button 
                        type="submit" 
                        className={`${canRenew 
                          ? 'bg-green-600 hover:bg-green-700' 
                          : 'bg-gray-400 cursor-not-allowed'
                        } text-white`}
                        disabled={renewSubscriptionMutation.isPending || !canRenew}
                        title={!canRenew ? `Outstanding balance of $${outstandingBalance.toFixed(2)} must be paid` : ''}
                      >
                        {renewSubscriptionMutation.isPending 
                          ? "Processing..." 
                          : canRenew 
                            ? "Renew Subscription" 
                            : `Pay Balance ($${outstandingBalance.toFixed(2)}) First`
                        }
                      </Button>
                    );
                  })()}
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
      </DialogContent>
    </Dialog>
  );
}