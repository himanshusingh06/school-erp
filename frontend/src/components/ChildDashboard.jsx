import React, { useState, useEffect } from 'react';
import { useParams, useOutletContext, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { ArrowLeft, User, Calendar, IndianRupee, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import PrintReceipt from './PrintReceipt';

const ChildDashboard = () => {
  const { studentId } = useParams();
  const { token } = useOutletContext();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [student, setStudent] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [fees, setFees] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  // Print receipt overlay state
  const [activeReceipt, setActiveReceipt] = useState(null);

  useEffect(() => {
    // Fetch student basic details (using children-detail)
    fetch("https://school-erp-7xl9.onrender.com/parents/children-detail", {
      headers: { "Authorization": `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const found = data.find(child => child.id === parseInt(studentId));
          setStudent(found || null);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));

    // Fetch attendance
    fetch(`https://school-erp-7xl9.onrender.com/attendance/student/${studentId}`, {
      headers: { "Authorization": `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setAttendance(Array.isArray(data) ? data : []);
      })
      .catch(console.error);

    // Fetch fees
    fetch(`https://school-erp-7xl9.onrender.com/fees/student/${studentId}`, {
      headers: { "Authorization": `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setFees(Array.isArray(data) ? data : []);
      })
      .catch(console.error);

    // Fetch marks/results
    fetch(`https://school-erp-7xl9.onrender.com/marks/student/${studentId}`, {
      headers: { "Authorization": `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setResults(Array.isArray(data) ? data : []);
      })
      .catch(console.error);
  }, [studentId, token]);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'attendance', label: 'Attendance', icon: Calendar },
    { id: 'fees', label: 'Fees', icon: IndianRupee },
    { id: 'results', label: 'Results', icon: FileText }
  ];

  // Extract all payments/receipts from child fee records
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
    return <div className="p-4 text-slate-500 animate-in fade-in">Loading child details...</div>;
  }

  if (!student) {
    return (
      <div className="p-4 flex flex-col items-start gap-4 animate-in fade-in">
        <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <div className="text-slate-500">Child not found or you do not have permission.</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            {student.first_name} {student.last_name}
          </h2>
          <p className="text-sm text-slate-500">
            Class: {student.class_name || 'N/A'} • Roll No: {student.roll_number || 'N/A'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-slate-200">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                isActive 
                  ? 'border-blue-600 text-blue-600' 
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-2">
        {activeTab === 'overview' && (
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-800">Student Profile</CardTitle>
                <CardDescription className="text-slate-500">Basic personal and academic details</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-slate-500">Full Name</p>
                    <p className="font-medium text-slate-900">{student.first_name} {student.last_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Email</p>
                    <p className="font-medium text-slate-900">{student.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Class</p>
                    <p className="font-medium text-slate-900">{student.class_name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Roll Number</p>
                    <p className="font-medium text-slate-900">{student.roll_number || 'N/A'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'attendance' && (
          <div className="grid gap-6">
            <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-800">Attendance Overview</CardTitle>
                <CardDescription className="text-slate-500">Past 30 days attendance history</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                    {(() => {
                      const days = [];
                      const today = new Date();
                      for (let i = 29; i >= 0; i--) {
                        const d = new Date(today);
                        d.setDate(d.getDate() - i);
                        
                        const dString = d.toISOString().split('T')[0];
                        const record = attendance.find(a => a.date.startsWith(dString));
                        
                        let statusColor = "bg-slate-100 border-slate-200 text-slate-400";
                        if (record) {
                          const s = record.status?.toLowerCase();
                          if (s === "present") statusColor = "bg-green-100 border-green-300 text-green-700";
                          else if (s === "absent") statusColor = "bg-red-100 border-red-300 text-red-700";
                          else statusColor = "bg-slate-200 border-slate-300 text-slate-700";
                        } else {
                           const dayOfWeek = d.getDay();
                           if (dayOfWeek === 0 || dayOfWeek === 6) {
                             statusColor = "bg-slate-50 border-slate-200 text-slate-300 opacity-60"; 
                           }
                        }

                        days.push(
                          <div key={dString} className={`flex flex-col items-center justify-center p-2 rounded-md border ${statusColor} shadow-sm transition-transform hover:scale-105`}>
                            <span className="text-[10px] uppercase font-semibold tracking-wider opacity-80">{d.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                            <span className="text-lg font-bold">{d.getDate()}</span>
                          </div>
                        );
                      }
                      return days;
                    })()}
                  </div>
                  <div className="flex flex-wrap gap-4 items-center justify-center mt-6 text-sm">
                     <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-green-500 shadow-sm"></span> <span className="text-slate-600 font-medium">Present</span></div>
                     <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-red-500 shadow-sm"></span> <span className="text-slate-600 font-medium">Absent</span></div>
                     <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-slate-200 shadow-sm"></span> <span className="text-slate-500 font-medium">No Record</span></div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-800">Detailed Records</CardTitle>
                <CardDescription className="text-slate-500">List view of all attendance</CardDescription>
              </CardHeader>
              <CardContent>
                {attendance.length === 0 ? (
                  <div className="text-sm text-slate-500 py-4 text-center">No attendance records found.</div>
                ) : (
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Remarks</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {attendance.map((record, index) => (
                        <TableRow key={index}>
                          <TableCell className="font-medium text-slate-700">
                            {new Date(record.date).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant="outline" 
                              className={
                                record.status?.toLowerCase() === 'present' 
                                  ? 'bg-green-50 text-green-700 border-green-200' 
                                  : 'bg-red-50 text-red-700 border-red-200'
                              }
                            >
                              {record.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-slate-500">{record.remarks || '-'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'fees' && (
          <div className="flex flex-col gap-6">
            {/* Summary Cards */}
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
                    <Card className="shadow-sm border-slate-200/60 bg-white">
                      <CardHeader className="pb-2">
                        <CardDescription className="text-slate-500 font-medium">Total Paid Amount</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-green-600">₹{totalPaid}</div>
                      </CardContent>
                    </Card>

                    <Card className="shadow-sm border-slate-200/60 bg-white">
                      <CardHeader className="pb-2">
                        <CardDescription className="text-slate-500 font-medium">Outstanding Balance</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-red-600">₹{totalOutstanding}</div>
                      </CardContent>
                    </Card>

                    <Card className="shadow-sm border-slate-200/60 bg-white">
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
                <CardTitle className="text-lg text-slate-800">Fee Allocations & Invoices</CardTitle>
                <CardDescription className="text-slate-500">Statements generated for your child's current enrollment.</CardDescription>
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
                          <TableHead>Late Fine</TableHead>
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
                <CardTitle className="text-lg text-slate-800">Receipts & Payment History</CardTitle>
                <CardDescription className="text-slate-500">View and print receipts of payments received.</CardDescription>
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
                          <TableHead className="text-right">Action</TableHead>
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
          </div>
        )}

        {activeTab === 'results' && (
          <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-lg text-slate-800">Examination Results</CardTitle>
              <CardDescription className="text-slate-500">Marks obtained in recent exams</CardDescription>
            </CardHeader>
            <CardContent>
              {results.length === 0 ? (
                <div className="text-sm text-slate-500 py-4 text-center">No examination results found.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Exam</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Marks Obtained</TableHead>
                      <TableHead>Max Marks</TableHead>
                      <TableHead>Percentage</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.map((result, index) => {
                      const percentage = result.max_marks > 0 ? ((result.marks_obtained / result.max_marks) * 100).toFixed(1) : 0;
                      return (
                        <TableRow key={index}>
                          <TableCell className="font-medium text-slate-900">{result.exam_name || 'Mid Term'}</TableCell>
                          <TableCell className="text-slate-700">{result.subject_name || 'Mathematics'}</TableCell>
                          <TableCell className="text-slate-700">{result.marks_obtained}</TableCell>
                          <TableCell className="text-slate-700">{result.max_marks}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-full bg-slate-100 rounded-full h-2 max-w-[100px] overflow-hidden">
                                <div 
                                  className={`h-2 rounded-full ${percentage >= 40 ? 'bg-green-500' : 'bg-red-500'}`} 
                                  style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
                                ></div>
                              </div>
                              <span className="text-xs font-medium text-slate-600">{percentage}%</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Printable Receipt Overlay */}
      {activeReceipt && (
        <PrintReceipt
          student={student}
          payment={activeReceipt.payment}
          feeRecord={activeReceipt.feeRecord}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
};

export default ChildDashboard;
