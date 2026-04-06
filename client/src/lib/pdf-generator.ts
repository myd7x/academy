import jsPDF from 'jspdf';
import type { Player, Payment } from '@shared/schema';
import { ACTIVITIES, PAYMENT_METHODS } from './constants';

export function generateReceipt(player: Player, payment: Payment, allPayments?: Payment[]) {
  const pdf = new jsPDF();
  
  // Header with E1 branding
  pdf.setFontSize(20);
  pdf.setTextColor(30, 64, 175); // Academy blue
  pdf.text('E1 Sport', 105, 30, { align: 'center' });
  
  pdf.setFontSize(14);
  pdf.setTextColor(220, 38, 38); // Academy red
  pdf.text('Champions Academy', 105, 40, { align: 'center' });
  
  pdf.setFontSize(12);
  pdf.setTextColor(0, 0, 0);
  pdf.text('Payment Receipt', 105, 55, { align: 'center' });
  
  // Receipt details
  const startY = 80;
  
  pdf.text(`Receipt #: ${payment.receiptNumber}`, 20, startY);
  pdf.text(`Player: ${player.fullName}`, 20, startY + 10);
  
  const activity = ACTIVITIES[player.activity as keyof typeof ACTIVITIES];
  pdf.text(`Activity: ${activity?.emoji} ${activity?.label}`, 20, startY + 20);
  
  pdf.text(`Date: ${new Date(payment.paymentDate).toLocaleDateString()}`, 20, startY + 30);
  
  const paymentMethod = PAYMENT_METHODS[payment.paymentMethod as keyof typeof PAYMENT_METHODS];
  pdf.text(`Payment Method: ${paymentMethod?.label}`, 20, startY + 40);
  
  // Payment breakdown
  pdf.line(20, startY + 55, 190, startY + 55);
  
  pdf.text(`Subscription Fee: $${payment.subscriptionFee}`, 20, startY + 70);
  pdf.text(`Amount Paid (Current): $${payment.amountPaid}`, 20, startY + 80);
  pdf.text(`Balance Remaining: $${payment.remainingBalance}`, 20, startY + 90);
  
  pdf.line(20, startY + 105, 190, startY + 105);
  
  let currentY = startY + 120;
  
  // Historical Payments Section
  if (allPayments && allPayments.length > 0) {
    pdf.setFontSize(14);
    pdf.setTextColor(30, 64, 175);
    pdf.text('Payment History', 20, currentY);
    
    currentY += 15;
    pdf.setFontSize(10);
    pdf.setTextColor(100, 100, 100);
    pdf.text('Date', 20, currentY);
    pdf.text('Receipt #', 60, currentY);
    pdf.text('Method', 100, currentY);
    pdf.text('Amount', 140, currentY);
    pdf.text('Balance', 170, currentY);
    
    currentY += 5;
    pdf.line(20, currentY, 190, currentY);
    
    pdf.setTextColor(0, 0, 0);
    // Sort payments by date descending and take up to 10
    const sortedPayments = [...allPayments].sort((a, b) => 
      new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime()
    ).slice(0, 10);
    
    sortedPayments.forEach((p) => {
      currentY += 10;
      if (currentY > 270) { // Add new page if we run out of room
        pdf.addPage();
        currentY = 20;
      }
      
      const pMethod = PAYMENT_METHODS[p.paymentMethod as keyof typeof PAYMENT_METHODS]?.label || p.paymentMethod;
      pdf.text(new Date(p.paymentDate).toLocaleDateString(), 20, currentY);
      pdf.text(p.receiptNumber || 'N/A', 60, currentY);
      pdf.text(pMethod, 100, currentY);
      pdf.text(`$${p.amountPaid}`, 140, currentY);
      pdf.text(`$${p.remainingBalance}`, 170, currentY);
    });
    
    currentY += 15;
  }
  
  // Footer
  pdf.setFontSize(10);
  pdf.setTextColor(100, 100, 100);
  pdf.text('Thank you for choosing E1 Sport Champions Academy', 105, currentY + 10, { align: 'center' });
  
  return pdf;
}

export function generatePlayerProfile(player: Player, payments: Payment[], sessions: any[]) {
  const pdf = new jsPDF();
  
  // Header
  pdf.setFontSize(20);
  pdf.setTextColor(30, 64, 175);
  pdf.text('E1 Sport Champions Academy', 105, 30, { align: 'center' });
  
  pdf.setFontSize(16);
  pdf.setTextColor(0, 0, 0);
  pdf.text('Player Profile', 105, 45, { align: 'center' });
  
  // Player details
  const startY = 70;
  
  pdf.setFontSize(14);
  pdf.text(`Name: ${player.fullName}`, 20, startY);
  pdf.text(`Player ID: ${player.id}`, 20, startY + 15);
  pdf.text(`Date of Birth: ${new Date(player.dateOfBirth).toLocaleDateString()}`, 20, startY + 30);
  
  const activity = ACTIVITIES[player.activity as keyof typeof ACTIVITIES];
  pdf.text(`Activity: ${activity?.emoji} ${activity?.label}`, 20, startY + 45);
  
  pdf.text(`Phone: ${player.phoneNumber || 'N/A'}`, 20, startY + 60);
  pdf.text(`Email: ${player.email || 'N/A'}`, 20, startY + 75);
  
  // Subscription info
  pdf.text(`Subscription Date: ${new Date(player.subscriptionDate).toLocaleDateString()}`, 20, startY + 95);
  pdf.text(`Renewal Date: ${new Date(player.renewalDate).toLocaleDateString()}`, 20, startY + 110);
  pdf.text(`Sessions: ${player.sessionsAttended}/${player.totalSessionsAllowed}`, 20, startY + 125);
  
  // Payment history
  if (payments.length > 0) {
    pdf.setFontSize(12);
    pdf.text('Payment History:', 20, startY + 150);
    
    payments.slice(0, 5).forEach((payment, index) => {
      const y = startY + 165 + (index * 15);
      pdf.text(`${new Date(payment.paymentDate).toLocaleDateString()} - $${payment.amountPaid} (${payment.paymentMethod})`, 25, y);
    });
  }
  
  return pdf;
}
