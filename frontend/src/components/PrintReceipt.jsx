import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './ui/button';
import { Printer, X, IndianRupee } from 'lucide-react';

const PrintReceipt = ({ student, payment, feeRecord, onClose }) => {
  if (!student || !payment || !feeRecord) return null;

  // Safe parsing of numeric values
  const items = feeRecord.items || [];
  const subtotal = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const additionalAmount = Number(payment.additional_fee_amount) || 0;
  const discountGiven = Number(payment.discount) || 0;
  const totalPaid = Number(payment.amount_paid) || 0;
  
  // Calculate remaining balance at the time of/after this payment
  // feeRecord already contains latest paid_amount, discount, etc. from backend.
  // remaining = amount_due - total_discount - total_paid_amount
  const remainingBalance = Math.max(0, 
    (Number(feeRecord.amount_due) || 0) - 
    (Number(feeRecord.discount) || 0) - 
    (Number(feeRecord.paid_amount) || 0)
  );

  // We add a class to body when this modal is open to handle printing
  useEffect(() => {
    document.body.classList.add('print-receipt-active');
    return () => {
      document.body.classList.remove('print-receipt-active');
    };
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const receiptContent = (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto print-overlay">
      {/* Styles to inject for printing */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          /* Hide everything in the body except the overlay */
          body > :not(.print-overlay) {
            display: none !important;
          }
          
          /* The overlay should become the full page */
          .print-overlay {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            height: auto !important;
            background: transparent !important;
            padding: 0 !important;
            margin: 0 !important;
            display: block !important;
          }
          
          /* Format the receipt itself for A4 */
          #printable-receipt {
            position: relative !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 20px !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            background-color: white !important;
          }
          
          /* Hide buttons */
          .no-print {
            display: none !important;
          }
        }
      `}} />

      <div 
        id="printable-receipt" 
        className="relative w-full max-w-2xl bg-white rounded-xl shadow-xl border border-slate-200 p-8 flex flex-col gap-6"
      >
        {/* Close & Print Buttons for screen view */}
        <div className="absolute top-4 right-4 flex items-center gap-2 no-print">
          <Button variant="outline" size="sm" onClick={handlePrint} className="gap-2 text-slate-700">
            <Printer className="h-4 w-4" /> Print Receipt
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* School Header */}
        <div className="flex flex-col items-center text-center border-b pb-6 border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <img
              src="/Savarkar vidyamandir_logo.png"
              alt="Savarkar Vidya Mandir Crest"
              className="h-12 w-12 rounded-full object-cover border-2 border-amber-400/50 shadow-xs"
            />
            <div className="text-left">
              <h2 className="text-2xl font-bold tracking-tight text-slate-800 font-heading">Savarkar Vidya Mandir</h2>
              <p className="text-xs text-slate-500">Affiliated to CBSE & Bihar Board • RTPS Code: 3025/17 • Mahendru, Patna - 800006</p>
            </div>
          </div>
          <div className="mt-3 px-4 py-1 bg-amber-50 border border-amber-200/60 text-amber-800 text-xs font-semibold rounded-full uppercase tracking-wider">
            Official Fee Payment Receipt
          </div>
        </div>

        {/* Receipt & Student Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b pb-6 border-slate-100 text-sm">
          {/* Student Section */}
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-700 uppercase tracking-wider text-xs">Student Details</h3>
            <div className="grid grid-cols-3 gap-y-1 text-slate-600">
              <span className="font-medium text-slate-500">Name:</span>
              <span className="col-span-2 font-semibold text-slate-800">{student.first_name} {student.last_name}</span>

              <span className="font-medium text-slate-500">Reg No:</span>
              <span className="col-span-2">{student.registration_number || 'N/A'}</span>

              <span className="font-medium text-slate-500">Roll No:</span>
              <span className="col-span-2">{student.roll_number || 'N/A'}</span>

              <span className="font-medium text-slate-500">Class:</span>
              <span className="col-span-2 font-medium">{student.class_name || 'N/A'}</span>
            </div>
          </div>

          {/* Payment Section */}
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-700 uppercase tracking-wider text-xs">Payment Information</h3>
            <div className="grid grid-cols-3 gap-y-1 text-slate-600">
              <span className="font-medium text-slate-500">Receipt No:</span>
              <span className="col-span-2 font-semibold text-blue-600">{payment.receipt_number}</span>

              <span className="font-medium text-slate-500">Date:</span>
              <span className="col-span-2">{payment.payment_date}</span>

              <span className="font-medium text-slate-500">Mode:</span>
              <span className="col-span-2 font-medium">{payment.payment_method}</span>

              <span className="font-medium text-slate-500">Remarks:</span>
              <span className="col-span-2 italic text-slate-500">{payment.remarks || 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* Itemized List */}
        <div className="space-y-3">
          <h3 className="font-semibold text-slate-700 uppercase tracking-wider text-xs">Fee Breakdown</h3>
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-sm text-left text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2">Head / Particulars</th>
                  <th className="px-4 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 ? (
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-800">{feeRecord.title}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-800">₹{subtotal || feeRecord.amount_due}</td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-2.5 font-medium text-slate-800">{item.head_name}</td>
                      <td className="px-4 py-2.5 text-right font-medium">₹{item.amount}</td>
                    </tr>
                  ))
                )}
                {additionalAmount > 0 && (
                  <tr className="bg-orange-50/30">
                    <td className="px-4 py-2.5 font-medium text-orange-800 flex items-center gap-1">
                      Additional Fee: {payment.additional_fee_head}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-orange-800">₹{additionalAmount}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Cost breakdown & remaining balance */}
        <div className="flex flex-col md:flex-row md:justify-end">
          <div className="w-full md:w-80 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Fee Subtotal:</span>
              <span className="font-medium">₹{subtotal || feeRecord.amount_due}</span>
            </div>

            {discountGiven > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount Given:</span>
                <span className="font-medium">- ₹{discountGiven}</span>
              </div>
            )}

            <div className="flex justify-between border-t pt-2 text-base font-bold text-slate-900">
              <span>Total Amount Collected:</span>
              <span className="text-blue-600">₹{totalPaid}</span>
            </div>
            
            {additionalAmount > 0 && (
              <div className="text-[10px] text-slate-400 text-right italic">
                (Includes ₹{additionalAmount} {payment.additional_fee_head})
              </div>
            )}

            <div className="flex justify-between border-t border-dashed pt-2 text-sm text-slate-500 font-medium">
              <span>Remaining Balance:</span>
              <span className={remainingBalance > 0 ? "text-red-600 font-semibold" : "text-green-600 font-semibold"}>
                ₹{remainingBalance}
              </span>
            </div>
          </div>
        </div>

        {/* Footer/Signatures */}
        <div className="mt-10 grid grid-cols-2 gap-4 text-center text-xs text-slate-400 border-t pt-10 border-slate-100">
          <div>
            <div className="h-10"></div>
            <div className="border-t border-slate-200/60 w-36 mx-auto pt-1 font-medium">Student / Parent Sign</div>
          </div>
          <div>
            <div className="h-10"></div>
            <div className="border-t border-slate-200/60 w-36 mx-auto pt-1 font-medium">Authorized Cashier</div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(receiptContent, document.body);
};

export default PrintReceipt;
