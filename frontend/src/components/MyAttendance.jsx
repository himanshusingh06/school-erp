import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { useSession } from '../context/SessionContext';

const MyAttendance = () => {
  const { user, token } = useOutletContext();
  const { getHeaders } = useSession();
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("https://school-erp-7xl9.onrender.com/students/my-attendance", {
      headers: getHeaders()
    })
      .then(res => res.json())
      .then(data => {
        setAttendance(Array.isArray(data) ? data : []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  const totalRecords = attendance.length;
  const presentCount = attendance.filter(a => a.status?.toLowerCase() === 'present').length;
  const absentCount = attendance.filter(a => a.status?.toLowerCase() === 'absent').length;
  const percentage = totalRecords > 0 ? ((presentCount / totalRecords) * 100).toFixed(1) : 0;

  if (loading) {
    return <div className="p-4 text-slate-500 animate-in fade-in">Loading attendance...</div>;
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">My Attendance</h2>
        <p className="text-sm text-slate-500">View your daily attendance records.</p>
      </div>

      <div className="grid gap-6">
        <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-800">Attendance Calendar</CardTitle>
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Present</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold text-slate-900">{presentCount}</div>
            </CardContent>
          </Card>
          <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Absent</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold text-slate-900">{absentCount}</div>
            </CardContent>
          </Card>
          <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Attendance Percentage</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold text-slate-900">{percentage}%</div>
            </CardContent>
          </Card>
        </div>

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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MyAttendance;
