import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { generateReceipt } from "@/lib/pdf-generator";
import type { Player, Payment } from "@shared/schema";

interface ReceiptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  player?: Player;
  payment?: Payment;
}

export default function ReceiptModal({ 
  open, 
  onOpenChange, 
  player, 
  payment 
}: ReceiptModalProps) {
  
  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    if (player && payment) {
      const pdf = generateReceipt(player, payment);
      pdf.save(`receipt-${payment.receiptNumber}.pdf`);
    }
  };

  if (!player || !payment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Payment Receipt</DialogTitle>
          <DialogDescription>
            Download or print payment receipt for {player.fullName}
          </DialogDescription>
        </DialogHeader>

        <div id="receipt-content" className="p-6">
          {/* Receipt Header */}
          <div className="text-center mb-6">
            <div className="flex items-center justify-center space-x-3 mb-2">
              <div className="w-12 h-12 bg-academy-blue rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-lg">E1</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">E1 Sport</h2>
                <p className="text-sm text-academy-red font-medium">Champions Academy</p>
              </div>
            </div>
            <p className="text-sm text-gray-600">Payment Receipt</p>
          </div>

          {/* Receipt Details */}
          <div className="space-y-3 mb-6">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Receipt #:</span>
              <span className="text-sm font-medium">{payment.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Player:</span>
              <span className="text-sm font-medium">{player.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Date:</span>
              <span className="text-sm font-medium">
                {new Date(payment.paymentDate).toLocaleDateString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Payment Method:</span>
              <span className="text-sm font-medium">
                {payment.paymentMethod.charAt(0).toUpperCase() + payment.paymentMethod.slice(1)}
              </span>
            </div>
          </div>

          {/* Payment Breakdown */}
          <div className="border-t border-gray-200 pt-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Subscription Fee:</span>
              <span className="text-sm">${payment.subscriptionFee}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Amount Paid:</span>
              <span className="text-sm font-medium text-green-600">${payment.amountPaid}</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2">
              <span className="text-sm font-medium text-gray-900">Balance Remaining:</span>
              <span className="text-sm font-bold text-green-600">${payment.remainingBalance}</span>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center mt-6 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500">Thank you for choosing E1 Sport Champions Academy</p>
            <p className="text-xs text-gray-500 mt-1">Contact: info@e1sport.com | +966 XXX XXX XXX</p>
          </div>
        </div>

        <div className="flex space-x-4 p-6 border-t">
          <Button 
            className="flex-1 bg-academy-blue hover:bg-academy-blue-light text-white"
            onClick={handlePrint}
          >
            Print Receipt
          </Button>
          <Button 
            variant="outline" 
            className="flex-1"
            onClick={handleDownloadPDF}
          >
            Download PDF
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
