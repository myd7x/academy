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
  allPayments?: Payment[];
}

export default function ReceiptModal({ 
  open, 
  onOpenChange, 
  player, 
  payment,
  allPayments
}: ReceiptModalProps) {
  
  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    if (player && payment) {
      const pdf = generateReceipt(player, payment, allPayments);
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
              <img 
                src="/e1-sport-logo.jpg" 
                alt="E1 Sport Champions Academy" 
                className="w-14 h-14 object-contain rounded-lg shadow-sm"
              />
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
              <span className="text-sm text-gray-600">Amount Paid (Current):</span>
              <span className="text-sm font-medium text-green-600">${payment.amountPaid}</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2">
              <span className="text-sm font-medium text-gray-900">Balance Remaining:</span>
              <span className="text-sm font-bold border-b border-gray-300 pb-1 text-green-600">${payment.remainingBalance}</span>
            </div>
          </div>
          
          {/* History */}
          {allPayments && allPayments.length > 0 && (
            <div className="mt-4 border-t border-gray-200 pt-4">
              <h3 className="text-sm font-bold text-gray-900 mb-2">Payment History</h3>
              <div className="space-y-2 max-h-[150px] overflow-y-auto pr-2">
                {[...allPayments]
                  .sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime())
                  .slice(0, 10)
                  .map((p) => (
                    <div key={p.id} className="flex justify-between text-xs items-center p-2 rounded bg-gray-50 border">
                      <div>
                        <span className="font-semibold">{new Date(p.paymentDate).toLocaleDateString()}</span>
                        <div className="text-gray-500">Receipt: {p.receiptNumber}</div>
                      </div>
                      <div className="text-right">
                        <span className="text-green-600 font-bold">${p.amountPaid}</span>
                        <div className="text-gray-500">Method: {p.paymentMethod}</div>
                      </div>
                    </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="text-center mt-6 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500">Thank you for choosing E1 Sport Champions Academy</p>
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
