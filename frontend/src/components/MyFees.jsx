import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Button } from './ui/button';
import { IndianRupee, FileText, Calendar, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import PrintReceipt from './PrintReceipt';

const MyFees = () => {
  const { user, token } = useOutletContext();
  const [fees, setFees] = useState([]);
  const [studentDetails, setStudentDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Print receipt overlay state
  const [activeReceipt, setActiveReceipt] = useState(null);

  const studentProfileId = user?.student_profile?.id;

  useEffect(() => {
    if (!studentProfileId) {
      setError('Student profile not found.');
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        // Fetch student detailed profile (to get class_name)
        const profileRes = await fetch("http://localhost:8000/students/my-profile", {
          headers: { "Authorization": `Bearer ${token}` }
        });
        if (profileRes.ok) {
          const profileData = await profileRes.json();
          setStudentDetails(profileData);
        }

        // Fetch student fees
        const feesRes = await fetch(`http://localhost:8000/fees/student/${studentProfileId}`, {
          headers: { "Authorization": `Bearer ${token}` }
        });
        if (feesRes.ok) {
          const feesData = await feesRes.json();
          setFees(feesData);
        } else {
          setError('Failed to load your fee records.');
        }
      } catch (err) {
        setError('Network error. Failed to load fee data.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [studentProfileId, token]);

  // Extract all payments/receipts from the fee records
  const allPayments = [];
  fees.forEach(fee => {
    if (fee.payments && fee.payments.length > 0) {
      fee.payments.forEach(pay => {
        allPayments.push({
          ...pay,
          feeRecord: fee
        });
      });
    }
  });

  // Sort payments by date descending
  allPayments.sort((a, b) => new Date(b.payment_date) - new Date(a.payment_date));

  if (loading) {
    return <div className="p-6 text-slate-500 animate-in fade-in">Loading fee workspace...</div>;
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-2 p-4 text-sm bg-red-50 border border-red-200 text-red-700 rounded-lg">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6 animate-in fade-in duration-500 pb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Fees</h1>
        <p className="text-slate-500">Track your billing summary, monthly fee allocations, and printable transaction history.</p>
      </div>

      {/* Grid Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {(() => {
          const totalPaid = fees.reduce((sum, f) => sum + (Number(f.paid_amount) || 0), 0);
          const totalOutstanding = fees.reduce((sum, f) => {
            const balance = (Number(f.amount_due) || 0) + (Number(f.late_fine_accumulated) || 0) - (Number(f.discount) || 0) - (Number(f.paid_amount) || 0);
            return sum + Math.max(0, balance);
          }, 0);
          const activeDuesCount = fees.filter(f => f.status !== 'Paid').length;

          return (
            <>
              <Card className="shadow-sm border-slate-200 bg-white">
                <CardHeader className="pb-2">
                  <CardDescription className="text-slate-500 font-medium">Total Paid Amount</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">₹{totalPaid}</div>
                </CardContent>
              </Card>

              <Card className="shadow-sm border-slate-200 bg-white">
                <CardHeader className="pb-2">
                  <CardDescription className="text-slate-500 font-medium">Outstanding Balance</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">₹{totalOutstanding}</div>
                </CardContent>
              </Card>

              <Card className="shadow-sm border-slate-200 bg-white">
                <CardHeader className="pb-2">
                  <CardDescription className="text-slate-500 font-medium">Pending Statements</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-slate-700">{activeDuesCount}</div>
                </CardContent>
              </Card>
            </>
          );
        })()}
      </div>

      {/* Fee Allocations Table */}
      <Card className="shadow-sm border-slate-200 bg-white">
        <CardHeader>
          <CardTitle>Fee Allocations & Invoices</CardTitle>
          <CardDescription>Statements generated for your current class enrollment.</CardDescription>
        </CardHeader>
        <CardContent>
          {fees.length === 0 ? (
            <div className="text-slate-500 text-center py-6 border rounded-lg border-dashed">No fee statements found.</div>
          ) : (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Fee Description</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Amount Due</TableHead>
                    <TableHead>Accumulated Fine</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Paid</TableHead>
                    <TableHead>Balance</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fees.map((fee) => {
                    const due = Number(fee.amount_due) || 0;
                    const fine = Number(fee.late_fine_accumulated) || 0;
                    const discount = Number(fee.discount) || 0;
                    const paid = Number(fee.paid_amount) || 0;
                    const balance = due + fine - discount - paid;
                    
                    let statusLabel = fee.status;
                    let badgeClass = 'bg-yellow-50 text-yellow-700 border-yellow-200';
                    
                    if (fee.status === 'Paid') {
                      badgeClass = 'bg-green-50 text-green-700 border-green-200';
                    } else if (new Date(fee.due_date) < new Date() && balance > 0) {
                      statusLabel = 'Overdue';
                      badgeClass = 'bg-red-50 text-red-700 border-red-200';
                    }

                    return (
                      <TableRow key={fee.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-semibold text-slate-800">{fee.title}</TableCell>
                        <TableCell className="text-slate-600">
                          {new Date(fee.due_date).toLocaleDateString(undefined, {
                            year: 'numeric', month: 'short', day: 'numeric'
                          })}
                        </TableCell>
                        <TableCell className="text-slate-700">₹{due}</TableCell>
                        <TableCell className="text-red-500">{fine > 0 ? `₹${fine}` : '-'}</TableCell>
                        <TableCell className="text-green-600">{discount > 0 ? `₹${discount}` : '-'}</TableCell>
                        <TableCell className="text-slate-700">₹{paid}</TableCell>
                        <TableCell className="font-semibold text-slate-900">₹{Math.max(0, balance)}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className={badgeClass}>{statusLabel}</Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Receipts Table */}
      <Card className="shadow-sm border-slate-200 bg-white">
        <CardHeader>
          <CardTitle>Receipts & Transaction History</CardTitle>
          <CardDescription>Review and download receipt records of your past payments.</CardDescription>
        </CardHeader>
        <CardContent>
          {allPayments.length === 0 ? (
            <div className="text-slate-500 text-center py-6 border rounded-lg border-dashed">No past transactions found.</div>
          ) : (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Receipt Number</TableHead>
                    <TableHead>Payment Date</TableHead>
                    <TableHead>Fee Account</TableHead>
                    <TableHead>Payment Mode</TableHead>
                    <TableHead>Amount Paid</TableHead>
                    <TableHead>Discount Applied</TableHead>
                    <TableHead className="text-right">Invoice</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allPayments.map((pay) => (
                    <TableRow key={pay.id} className="hover:bg-slate-50/50">
                      <TableCell className="font-semibold text-slate-800">{pay.receipt_number}</TableCell>
                      <TableCell className="text-slate-600">{pay.payment_date}</TableCell>
                      <TableCell className="text-slate-600 font-medium">{pay.feeRecord?.title}</TableCell>
                      <TableCell className="text-slate-600">{pay.payment_method}</TableCell>
                      <TableCell className="font-bold text-slate-800">₹{pay.amount_paid}</TableCell>
                      <TableCell className="text-green-600">{pay.discount > 0 ? `₹${pay.discount}` : '-'}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveReceipt({
                            student: studentDetails || {
                              first_name: user.first_name,
                              last_name: user.last_name,
                              registration_number: user.student_profile?.registration_number,
                              roll_number: user.student_profile?.roll_number,
                              class_name: ''
                            },
                            payment: pay,
                            feeRecord: pay.feeRecord
                          })}
                          className="gap-1.5 text-blue-600 border-blue-200 hover:bg-blue-50/50"
                        >
                          <FileText className="h-3.5 w-3.5" /> Print Receipt
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Printable Receipt Overlay */}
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

export default MyFees;
