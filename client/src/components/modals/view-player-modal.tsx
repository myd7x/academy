import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ACTIVITIES, SUBSCRIPTION_STATUS_COLORS } from "@/lib/constants";
import { format } from "date-fns";
import { User, Calendar, Phone, Mail, Activity, DollarSign } from "lucide-react";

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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900 flex items-center">
            <User className="mr-2 h-6 w-6" />
            Player Details - {playerData.fullName}
          </DialogTitle>
        </DialogHeader>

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

        {/* Action Buttons */}
        <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}