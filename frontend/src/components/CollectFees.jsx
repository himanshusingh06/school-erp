import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Search, User, CreditCard, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import PrintReceipt from './PrintReceipt';
import { useSession } from '../context/SessionContext';

const CollectFees = () => {
  const { token } = useOutletContext();
  const { getHeaders, selectedSessionId } = useSession();
  
  // Search & Student state
  const [searchReg, setSearchReg] = useState('');
  const [student, setStudent] = useState(null);
  const [fees, setFees] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [generalSuccess, setGeneralSuccess] = useState('');

  // Payment Modal state
  const [selectedFee, setSelectedFee] = useState(null);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [amountToPay, setAmountToPay] = useState('');
  const [discountToApply, setDiscountToApply] = useState('0');
  const [additionalFeeHead, setAdditionalFeeHead] = useState('');
  const [additionalFeeAmount, setAdditionalFeeAmount] = useState('0');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [remarks, setRemarks] = useState('');
  const [payError, setPayError] = useState('');
  const [payLoading, setPayLoading] = useState(false);

  // Receipt overlay state
  const [activeReceipt, setActiveReceipt] = useState(null);

  useEffect(() => {
    if (student) {
      fetchStudentFees(student.student_profile_id);
    }
  }, [selectedSessionId]);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!searchReg.trim()) return;

    setSearchLoading(true);
    setSearchError('');
    setGeneralSuccess('');
    setStudent(null);
    setFees([]);

    try {
      const response = await fetch(`https://school-erp-7xl9.onrender.com/students/search?registration_number=${encodeURIComponent(searchReg.trim())}`, {
        headers: getHeaders()
      });

      if (response.ok) {
        const studentData = await response.json();
        setStudent(studentData);
        setFees(studentData.fees || []);
      } else {
        const errData = await response.json();
        setSearchError(errData.detail || 'Student not found.');
      }
    } catch (err) {
      setSearchError('Network error. Failed to find student.');
    } finally {
      setSearchLoading(false);
    }
  };

  const fetchStudentFees = async (studentProfileId) => {
    try {
      const response = await fetch(`https://school-erp-7xl9.onrender.com/fees/student/${studentProfileId}`, {
        headers: getHeaders()
      });
      if (response.ok) {
        const feesData = await response.json();
        setFees(feesData);
      } else {
        setSearchError('Failed to load student fee records.');
      }
    } catch (err) {
      setSearchError('Network error. Failed to load fee records.');
    }
  };

  const openPayModal = (fee) => {
    const balance = (Number(fee.amount_due) || 0) - (Number(fee.discount) || 0) - (Number(fee.paid_amount) || 0);
    setSelectedFee(fee);
    setAmountToPay(balance.toString());
    setDiscountToApply('0');
    setAdditionalFeeHead('');
    setAdditionalFeeAmount('0');
    setPaymentMode('Cash');
    setRemarks('');
    setPayError('');
    setIsPayModalOpen(true);
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!selectedFee) return;

    setPayError('');
    setPayLoading(true);

    const outstandingBalance = (Number(selectedFee.amount_due) || 0) - (Number(selectedFee.discount) || 0) - (Number(selectedFee.paid_amount) || 0);
    const amount = Number(amountToPay) || 0;
    const discount = Number(discountToApply) || 0;
    const additionalAmount = Number(additionalFeeAmount) || 0;

    if (amount <= 0 && discount <= 0) {
      setPayError('Please enter a valid payment amount or discount.');
      setPayLoading(false);
      return;
    }

    if (additionalAmount > 0 && !additionalFeeHead.trim()) {
      setPayError('Please provide an Additional Fee Head (e.g. Late Fine).');
      setPayLoading(false);
      return;
    }

    if (additionalAmount > 0 && !remarks.trim()) {
      setPayError('A remark is required when applying an additional fee.');
      setPayLoading(false);
      return;
    }

    const amountForDues = amount - additionalAmount;

    if (amountForDues + discount > outstandingBalance) {
      setPayError(`Payment applying to dues (₹${amountForDues}) + Discount (₹${discount}) cannot exceed outstanding balance of ₹${outstandingBalance}.`);
      setPayLoading(false);
      return;
    }

    const payload = {
      amount_paid: amount,
      payment_method: paymentMode,
      discount: discount,
      additional_fee_head: additionalAmount > 0 ? additionalFeeHead.trim() : null,
      additional_fee_amount: additionalAmount,
      remarks: remarks.trim() || undefined,
      payment_date: new Date().toISOString().split('T')[0]
    };

    try {
      const response = await fetch(`https://school-erp-7xl9.onrender.com/fees/${selectedFee.id}/pay`, {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const paymentResponse = await response.json();
        
        const updatedFeesResponse = await fetch(`https://school-erp-7xl9.onrender.com/fees/student/${student.student_profile_id}`, {
          headers: getHeaders()
        });

        let updatedFeeRecord = selectedFee;
        if (updatedFeesResponse.ok) {
          const updatedFees = await updatedFeesResponse.json();
          setFees(updatedFees);
          updatedFeeRecord = updatedFees.find(f => f.id === selectedFee.id) || selectedFee;
        }

        setGeneralSuccess(`Payment of ₹${amount} recorded successfully for ${selectedFee.title}!`);
        setIsPayModalOpen(false);

        setActiveReceipt({
          student,
          payment: paymentResponse,
          feeRecord: updatedFeeRecord
        });
      } else {
        const errData = await response.json();
        setPayError(errData.detail || 'Failed to submit payment.');
      }
    } catch (err) {
      setPayError('Network error. Failed to record payment.');
    } finally {
      setPayLoading(false);
    }
  };

  const handlePrintPastPayment = (fee, pay) => {
    setActiveReceipt({
      student,
      payment: pay,
      feeRecord: fee
    });
  };

  return (
    <div className="flex flex-col gap-6 p-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Collect Student Fees</h1>
        <p className="text-slate-500">Search student profile and process outstanding academic payments.</p>
      </div>

      <Card className="shadow-sm border-slate-200 bg-white">
        <CardContent className="pt-6">
          <form onSubmit={handleSearch} className="flex gap-3 max-w-lg">
            <Input
              type="text"
              placeholder="Enter Student Registration Number (e.g. REG-2024-0001)"
              value={searchReg}
              onChange={(e) => setSearchReg(e.target.value)}
              className="flex-1"
              required
            />
            <Button type="submit" disabled={searchLoading} className="bg-blue-600 hover:bg-blue-700 gap-2 shrink-0">
              <Search className="h-4 w-4" /> {searchLoading ? 'Searching...' : 'Search'}
            </Button>
          </form>
          {searchError && (
            <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
              <AlertCircle className="h-4 w-4" /> {searchError}
            </p>
          )}
          {generalSuccess && (
            <p className="text-sm text-green-600 mt-2 flex items-center gap-1">
              <CheckCircle className="h-4 w-4" /> {generalSuccess}
            </p>
          )}
        </CardContent>
      </Card>

      {student && (
        <div className="grid gap-6 animate-in fade-in duration-300">
          <Card className="shadow-sm border-slate-200 bg-gradient-to-r from-blue-50/50 via-slate-50 to-white">
            <CardHeader className="flex flex-row items-center gap-4 pb-4">
              <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                <User className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-lg text-slate-800">
                  {student.first_name} {student.last_name}
                </CardTitle>
                <CardDescription>
                  Registration Number: <span className="font-semibold text-slate-700">{student.registration_number}</span>
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-slate-400 font-medium">Class / Section</p>
                  <p className="font-semibold text-slate-800">{student.class_name || 'Not Assigned'}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-medium">Roll Number</p>
                  <p className="font-semibold text-slate-800">{student.roll_number || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-medium">Email Address</p>
                  <p className="font-semibold text-slate-800">{student.email}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-medium">Status</p>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Active</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200 bg-white">
            <CardHeader>
              <CardTitle>Academic Fee Allocations</CardTitle>
              <CardDescription>View monthly balances and record new payments.</CardDescription>
            </CardHeader>
            <CardContent>
              {fees.length === 0 ? (
                <div className="text-slate-500 py-6 text-center border rounded-lg border-dashed">No fee configurations allocated for this student.</div>
              ) : (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow>
                        <TableHead>Fee Title</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Total Due</TableHead>
                        <TableHead>Discount</TableHead>
                        <TableHead>Paid Amount</TableHead>
                        <TableHead>Balance</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fees.map((fee) => {
                        const totalDue = Number(fee.amount_due) || 0;
                        const discount = Number(fee.discount) || 0;
                        const paid = Number(fee.paid_amount) || 0;
                        const balance = totalDue - discount - paid;
                        
                        return (
                          <React.Fragment key={fee.id}>
                            <TableRow className="hover:bg-slate-50/50">
                              <TableCell className="font-semibold text-slate-800">{fee.title}</TableCell>
                              <TableCell className="text-slate-600">
                                {new Date(fee.due_date).toLocaleDateString(undefined, {
                                  year: 'numeric', month: 'short', day: 'numeric'
                                })}
                              </TableCell>
                              <TableCell className="text-slate-700">₹{totalDue}</TableCell>
                              <TableCell className="text-green-600 font-medium">
                                {discount > 0 ? `₹${discount}` : '-'}
                              </TableCell>
                              <TableCell className="text-blue-600">₹{paid}</TableCell>
                              <TableCell className="font-bold text-slate-900">
                                <span className={balance > 0 ? "text-red-600" : "text-green-600"}>
                                  ₹{balance}
                                </span>
                              </TableCell>
                              <TableCell className="text-right">
                                {balance > 0 ? (
                                  <Button size="sm" onClick={() => openPayModal(fee)} className="bg-blue-600 hover:bg-blue-700 gap-1">
                                    <CreditCard className="h-3.5 w-3.5" /> Pay
                                  </Button>
                                ) : (
                                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                    Paid
                                  </Badge>
                                )}
                              </TableCell>
                            </TableRow>

                            {fee.payments && fee.payments.length > 0 && (
                              <TableRow className="bg-slate-50/30 hover:bg-slate-50/30 border-b border-slate-100">
                                <TableCell colSpan={7} className="py-2.5 px-6">
                                  <div className="flex flex-col gap-1.5 pl-6 border-l-2 border-slate-200">
                                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Payment Transaction History:</p>
                                    <div className="grid gap-2">
                                      {fee.payments.map((pay) => (
                                        <div key={pay.id} className="flex justify-between items-center text-xs text-slate-600 bg-white border border-slate-150 p-2 rounded-md shadow-sm">
                                          <div>
                                            Receipt: <span className="font-semibold text-slate-800">{pay.receipt_number}</span> • 
                                            Collected: <span className="font-semibold text-slate-800">₹{pay.amount_paid}</span> via <span className="font-medium text-slate-700">{pay.payment_method}</span> on <span className="font-medium">{pay.payment_date}</span>
                                            {pay.additional_fee_amount > 0 && ` (Includes Additional Fee: ₹${pay.additional_fee_amount} for ${pay.additional_fee_head})`}
                                            {pay.discount > 0 && ` (Applied Discount: ₹${pay.discount})`}
                                            {pay.remarks && ` • Remarks: "${pay.remarks}"`}
                                          </div>
                                          <Button size="icon" variant="ghost" className="h-7 w-7 text-blue-600 hover:bg-blue-50" onClick={() => handlePrintPastPayment(fee, pay)}>
                                            <FileText className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </TableCell>
                              </TableRow>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {isPayModalOpen && selectedFee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
              <h3 className="font-bold text-slate-800 text-lg">Process Fee Payment</h3>
              <p className="text-xs text-slate-500">{selectedFee.title}</p>
            </div>
            
            <form onSubmit={handleConfirmPayment} className="p-6 space-y-4">
              {payError && (
                <div className="p-3 text-xs bg-red-50 border border-red-200 text-red-600 rounded-md flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{payError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Outstanding Balance</label>
                <div className="text-2xl font-bold text-red-600">
                  ₹{(Number(selectedFee.amount_due) || 0) - (Number(selectedFee.discount) || 0) - (Number(selectedFee.paid_amount) || 0)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Total Amount Collected (₹) *</label>
                  <Input
                    type="number"
                    min="0"
                    value={amountToPay}
                    onChange={(e) => setAmountToPay(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Discount to Apply (₹)</label>
                  <Input
                    type="number"
                    min="0"
                    value={discountToApply}
                    onChange={(e) => setDiscountToApply(e.target.value)}
                  />
                </div>
              </div>

              <div className="p-3 bg-orange-50 border border-orange-100 rounded-lg space-y-3">
                <p className="text-xs font-medium text-orange-800 flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" /> Additional Fee (e.g. Late Fine)
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-700 uppercase">Fee Head</label>
                    <Input
                      type="text"
                      placeholder="e.g. Late Fine"
                      value={additionalFeeHead}
                      onChange={(e) => setAdditionalFeeHead(e.target.value)}
                      className="h-8 text-sm bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-700 uppercase">Amount (₹)</label>
                    <Input
                      type="number"
                      min="0"
                      value={additionalFeeAmount}
                      onChange={(e) => setAdditionalFeeAmount(e.target.value)}
                      className="h-8 text-sm bg-white"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-orange-700">
                  * Note: Additional fee amounts will NOT reduce the student's outstanding balance, they are simply recorded as additional collection. A remark is required.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Payment Mode *</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-200 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Remarks {additionalFeeAmount > 0 && <span className="text-red-500">*</span>}</label>
                <Input
                  type="text"
                  placeholder="e.g. Paid in full"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  required={Number(additionalFeeAmount) > 0}
                />
              </div>

              <div className="pt-4 border-t flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setIsPayModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={payLoading} className="bg-blue-600 hover:bg-blue-700">
                  {payLoading ? 'Processing...' : 'Confirm Payment'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeReceipt && (
        <PrintReceipt
          student={activeReceipt.student}
          payment={activeReceipt.payment}
          feeRecord={activeReceipt.feeRecord}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
};

export default CollectFees;
