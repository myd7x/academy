import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Receipt, Eye, Calendar } from "lucide-react";
import { PAYMENT_METHODS, PAYMENT_STATUS_COLORS } from "@/lib/constants";
import { format } from "date-fns";
import InstallmentTracker from "./installment-tracker";

export default function PaymentRecords() {
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  
  const { data: payments, isLoading } = useQuery({
    queryKey: ["/api/payments"],
  });

  if (isLoading) {
    return (
      <div className="lg:col-span-2">
        <Card className="animate-pulse">
          <CardContent className="p-6">
            <div className="h-64 bg-gray-200 rounded"></div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="lg:col-span-2">
      <Card>
        <CardHeader>
          <CardTitle>Payment Records</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Player
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Method
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {(payments as any)?.slice(0, 10).map((payment: any) => {
                  const method = PAYMENT_METHODS[payment.paymentMethod as keyof typeof PAYMENT_METHODS];
                  return (
                    <tr key={payment.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">Player #{payment.playerId.slice(0, 8)}</div>
                        <div className="text-sm text-gray-500">{payment.description || 'Subscription payment'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">${payment.amountPaid}</div>
                        <div className="text-xs text-gray-500">
                          Balance: ${payment.remainingBalance}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <span className="text-lg">{method.icon}</span>
                          <span className="text-sm">{method.label}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {format(new Date(payment.paymentDate), 'MMM dd, yyyy')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${PAYMENT_STATUS_COLORS[payment.paymentStatus as keyof typeof PAYMENT_STATUS_COLORS]}`}>
                          {payment.paymentStatus.charAt(0).toUpperCase() + payment.paymentStatus.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <Button variant="link" className="text-academy-blue hover:text-academy-blue-light p-0">
                          <Receipt className="h-4 w-4 mr-1" />
                          Receipt
                        </Button>
                        <Button variant="link" className="text-gray-600 hover:text-gray-900 p-0">
                          <Eye className="h-4 w-4 mr-1" />
                          Details
                        </Button>
                        {payment.description && payment.description.includes('Installment') && (
                          <Button 
                            variant="link" 
                            className="text-orange-600 hover:text-orange-700 p-0"
                            onClick={() => setSelectedPaymentId(payment.id)}
                          >
                            <Calendar className="h-4 w-4 mr-1" />
                            Installments
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      
      {/* Installment Tracker */}
      {selectedPaymentId && (
        <Card className="mt-6">
          <InstallmentTracker paymentId={selectedPaymentId} />
          <div className="p-4 border-t">
            <Button 
              variant="outline" 
              onClick={() => setSelectedPaymentId(null)}
            >
              Close Installment View
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
