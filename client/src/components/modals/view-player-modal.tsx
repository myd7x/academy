import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ACTIVITIES, SUBSCRIPTION_STATUS_COLORS } from "@/lib/constants";
import { format } from "date-fns";
import { User, Calendar, Phone, Mail, Activity, DollarSign, Printer } from "lucide-react";

interface ViewPlayerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playerId: string | null;
}

export default function ViewPlayerModal({ open, onOpenChange, playerId }: ViewPlayerModalProps) {
  const { data: player, isLoading } = useQuery({
    queryKey: ["/api/players", playerId],
    enabled: !!playerId && open,
  });

  if (!playerId || isLoading || !player) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded mb-4"></div>
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const playerData = player as any;
  const activity = playerData?.activity ? ACTIVITIES[playerData.activity as keyof typeof ACTIVITIES] : null;
  const age = playerData?.dateOfBirth ? new Date().getFullYear() - new Date(playerData.dateOfBirth).getFullYear() : 0;

  const handlePrint = () => {
    const printContent = document.getElementById('player-details-content');
    if (printContent) {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        const cleanedHTML = printContent.innerHTML
          .replace(/class="[^"]*"/g, '') // Remove all class attributes
          .replace(/style="[^"]*"/g, '') // Remove inline styles
          .replace(/<button[^>]*>.*?<\/button>/g, '') // Remove all buttons
          .replace(/no-print/g, ''); // Remove no-print references
        
        printWindow.document.write(`
          <html>
            <head>
              <title>Player Details - ${playerData.fullName}</title>
              <meta charset="utf-8">
              <style>
                body { 
                  font-family: Arial, sans-serif; 
                  line-height: 1.6; 
                  color: #333; 
                  max-width: 800px; 
                  margin: 0 auto; 
                  padding: 20px; 
                }
                .header { 
                  text-align: center; 
                  border-bottom: 2px solid #2563EB; 
                  padding-bottom: 20px; 
                  margin-bottom: 30px; 
                }
                .academy-logo { 
                  color: #2563EB; 
                  font-size: 24px; 
                  font-weight: bold; 
                }
                .academy-subtitle { 
                  color: #DC2626; 
                  font-size: 14px; 
                  margin-top: 5px; 
                }
                .section { 
                  margin-bottom: 25px; 
                  border: 1px solid #E5E7EB; 
                  padding: 15px; 
                  border-radius: 8px; 
                }
                .section-title { 
                  font-size: 18px; 
                  font-weight: bold; 
                  color: #1F2937; 
                  border-bottom: 1px solid #E5E7EB; 
                  padding-bottom: 8px; 
                  margin-bottom: 15px; 
                }
                .info-item { 
                  margin-bottom: 12px; 
                  display: flex;
                  align-items: flex-start;
                  gap: 12px;
                }
                .info-icon {
                  width: 20px;
                  height: 20px;
                  color: #9CA3AF;
                  flex-shrink: 0;
                }
                .info-content {
                  flex: 1;
                }
                .label { 
                  font-weight: bold; 
                  color: #374151; 
                  margin-bottom: 2px;
                }
                .value { 
                  color: #6B7280; 
                  font-size: 12px;
                }
                .badge { 
                  background: #DBEAFE; 
                  color: #1E40AF;
                  padding: 4px 8px; 
                  border-radius: 4px; 
                  font-size: 12px; 
                  display: inline-block; 
                }
                .medical-info {
                  background: #FEF2F2;
                  border: 1px solid #FECACA;
                  padding: 15px;
                  border-radius: 8px;
                  margin-top: 15px;
                }
                .medical-title {
                  color: #991B1B;
                  font-weight: bold;
                  margin-bottom: 10px;
                  font-size: 14px;
                }
                .medical-item {
                  margin-bottom: 8px;
                }
                .medical-label {
                  font-weight: bold;
                  color: #B91C1C;
                  font-size: 12px;
                }
                .medical-value {
                  color: #DC2626;
                  font-size: 12px;
                }
                .payment-summary { 
                  background: #F9FAFB; 
                  padding: 15px; 
                  border-radius: 6px; 
                  margin-top: 10px; 
                }
                @media print {
                  body { margin: 0; }
                  .no-print { display: none; }
                }
              </style>
            </head>
            <body>
              <div class="header">
                <div class="academy-logo">E1 Sport</div>
                <div class="academy-subtitle">Champions Academy</div>
                <div style="font-size: 18px; font-weight: bold; margin-top: 15px;">Player Profile Report</div>
                <div style="font-size: 14px; color: #6B7280; margin-top: 5px;">Generated on ${format(new Date(), 'MMMM dd, yyyy')}</div>
              </div>
              ${cleanedHTML}
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.print();
        printWindow.close();
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900 flex items-center justify-between">
            <div className="flex items-center">
              <User className="mr-2 h-6 w-6" />
              Player Details - {playerData.fullName}
            </div>
            <Button
              onClick={handlePrint}
              variant="outline"
              size="sm"
              className="no-print"
            >
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
          </DialogTitle>
          <DialogDescription>
            Complete profile and payment information for the selected player.
          </DialogDescription>
        </DialogHeader>

        <div id="player-details-content">
          {/* Print Header */}
          <div className="header hidden print:block text-center border-b-2 border-blue-600 pb-5 mb-8">
            <div className="academy-logo text-blue-600 text-2xl font-bold">E1 Sport</div>
            <div className="academy-subtitle text-red-600 text-sm mt-1">Champions Academy</div>
            <div className="text-lg font-semibold mt-3">Player Profile Report</div>
            <div className="text-sm text-gray-600 mt-1">Generated on {format(new Date(), 'MMMM dd, yyyy')}</div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Personal Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Personal Information</h3>
            
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <User className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium text-gray-900">{playerData.fullName}</p>
                  <p className="text-sm text-gray-500">Full Name</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="h-5 w-5 flex items-center justify-center bg-gray-100 rounded text-xs font-mono text-gray-600">
                  ID
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900 font-mono">{playerData.id}</p>
                  <p className="text-sm text-gray-500">Player ID</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <Calendar className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {format(new Date(playerData.dateOfBirth), 'MMMM dd, yyyy')} (Age: {age})
                  </p>
                  <p className="text-sm text-gray-500">Date of Birth</p>
                </div>
              </div>

              {playerData.phoneNumber && (
                <div className="flex items-center space-x-3">
                  <Phone className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{playerData.phoneNumber}</p>
                    <p className="text-sm text-gray-500">Phone Number</p>
                  </div>
                </div>
              )}

              {playerData.email && (
                <div className="flex items-center space-x-3">
                  <Mail className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{playerData.email}</p>
                    <p className="text-sm text-gray-500">Email Address</p>
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-3">
                <Activity className="h-5 w-5 text-gray-400" />
                <div>
                  <Badge className="bg-blue-100 text-blue-800">
                    {activity ? `${activity.emoji} ${activity.label}` : playerData?.activity || 'Unknown'}
                  </Badge>
                  <p className="text-sm text-gray-500 mt-1">Activity</p>
                </div>
              </div>

              {/* Medical Information */}
              {(playerData.specialNotes || playerData.medicalConditions || playerData.allergies || playerData.emergencyContact) && (
                <div className="mt-4 p-3 bg-red-50 rounded-lg border border-red-200">
                  <h4 className="text-sm font-medium text-red-900 mb-2">⚕️ Medical Information</h4>
                  <div className="space-y-2">
                    {playerData.specialNotes && (
                      <div>
                        <p className="text-xs text-red-700 font-medium">Special Notes:</p>
                        <p className="text-xs text-red-800">{playerData.specialNotes}</p>
                      </div>
                    )}
                    {playerData.medicalConditions && (
                      <div>
                        <p className="text-xs text-red-700 font-medium">Medical Conditions:</p>
                        <p className="text-xs text-red-800">{playerData.medicalConditions}</p>
                      </div>
                    )}
                    {playerData.allergies && (
                      <div>
                        <p className="text-xs text-red-700 font-medium">Allergies:</p>
                        <p className="text-xs text-red-800">{playerData.allergies}</p>
                      </div>
                    )}
                    {playerData.emergencyContact && (
                      <div>
                        <p className="text-xs text-red-700 font-medium">Emergency Contact:</p>
                        <p className="text-xs text-red-800">{playerData.emergencyContact}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Subscription Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Subscription Details</h3>
            
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-gray-900">Subscription Status</p>
                <Badge className={`mt-1 ${SUBSCRIPTION_STATUS_COLORS[playerData.subscriptionStatus as keyof typeof SUBSCRIPTION_STATUS_COLORS]}`}>
                  {playerData.subscriptionStatus === 'active' ? 'Active' : 
                   playerData.subscriptionStatus === 'expired' ? 'Expired' :
                   playerData.subscriptionStatus === 'renewal_due' ? 'Renewal Due' : 'Cancelled'}
                </Badge>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-900">Subscription Period</p>
                <p className="text-sm text-gray-600">
                  {format(new Date(playerData.subscriptionDate), 'MMM dd, yyyy')} - {format(new Date(playerData.renewalDate), 'MMM dd, yyyy')}
                </p>
              </div>

              <div className="flex items-center space-x-3">
                <DollarSign className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium text-gray-900">${playerData.monthlySubscriptionFee}</p>
                  <p className="text-sm text-gray-500">Monthly Fee</p>
                </div>
              </div>

              {/* Payment Tracking */}
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-sm font-medium text-gray-900 mb-2">Payment Status</p>
                {(() => {
                  const totalPaid = playerData.payments?.reduce((sum: number, payment: any) => 
                    sum + parseFloat(payment.amountPaid || "0"), 0) || 0;
                  const totalDue = parseFloat(playerData.monthlySubscriptionFee || "0");
                  const remainingBalance = Math.max(0, totalDue - totalPaid);
                  
                  return (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Total Due:</span>
                        <span className="font-medium">${totalDue.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Amount Paid:</span>
                        <span className="font-medium text-green-600">${totalPaid.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm border-t pt-2">
                        <span className="text-gray-600">Remaining Balance:</span>
                        <span className={`font-medium ${remainingBalance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                          ${remainingBalance.toFixed(2)}
                        </span>
                      </div>
                      {/* Payment Progress Bar */}
                      <div className="mt-2">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full transition-all duration-300 ${
                              totalPaid >= totalDue ? 'bg-green-500' : 'bg-blue-500'
                            }`}
                            style={{ 
                              width: `${Math.min(100, totalDue > 0 ? (totalPaid / totalDue) * 100 : 0)}%` 
                            }}
                          ></div>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 text-center">
                          {totalDue > 0 ? Math.round((totalPaid / totalDue) * 100) : 0}% paid
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div>
                <p className="text-sm font-medium text-gray-900">Sessions</p>
                <p className="text-sm text-gray-600">
                  {playerData.sessionsAttended}/{playerData.totalSessionsAllowed} attended
                  ({Math.max(0, playerData.totalSessionsAllowed - playerData.sessionsAttended)} remaining)
                </p>
              </div>

              {playerData.discountPercentage !== "0" && (
                <div>
                  <p className="text-sm font-medium text-gray-900">Discount</p>
                  <p className="text-sm text-gray-600">{playerData.discountPercentage}%</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Documents and Payments */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          {/* Documents */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 border-b pb-2 mb-3">Documents</h3>
            {playerData.documents && playerData.documents.length > 0 ? (
              <div className="space-y-2">
                {playerData.documents.map((doc: any) => (
                  <div key={doc.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="text-sm text-gray-700">{doc.documentType}</span>
                    <Button variant="link" size="sm">View</Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No documents uploaded</p>
            )}
          </div>

          {/* Recent Payments */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 border-b pb-2 mb-3">Recent Payments</h3>
            {playerData.payments && playerData.payments.length > 0 ? (
              <div className="space-y-2">
                {playerData.payments.slice(0, 3).map((payment: any) => (
                  <div key={payment.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <span className="text-sm font-medium text-gray-900">${payment.amountPaid}</span>
                      <p className="text-xs text-gray-500">{format(new Date(payment.paymentDate), 'MMM dd, yyyy')}</p>
                    </div>
                    <Badge variant="outline">{payment.paymentMethod}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No payments recorded</p>
            )}
          </div>
        </div>

        {/* Special Notes */}
        {playerData.specialNotes && (
          <div className="mt-6">
            <h3 className="text-lg font-medium text-gray-900 border-b pb-2 mb-3">Special Notes</h3>
            <p className="text-sm text-gray-700 bg-yellow-50 p-3 rounded">{playerData.specialNotes}</p>
          </div>
        )}

        </div> {/* End of print content */}

        {/* Action Buttons */}
        <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200 no-print">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}