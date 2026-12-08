import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { History, Users, Award } from "lucide-react"
import { useSession } from "../context/SessionContext"

const SessionHistory = () => {
  const { user, token } = useOutletContext()
  const { getHeaders } = useSession()
  const [sessions, setSessions] = useState([])
  const [selectedSessionId, setSelectedSessionId] = useState("")
  
  const [students, setStudents] = useState([])
  const [marks, setMarks] = useState([])
  
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("students")

  useEffect(() => {
    if (user.role !== "admin") return
    
    const fetchSessions = async () => {
      try {
        const res = await fetch("https://school-erp-7xl9.onrender.com/sessions/", {
          headers: getHeaders()
        })
        if (res.ok) {
          setSessions(await res.json())
        }
      } catch (err) {
        console.error(err)
      }
    }
    fetchSessions()
  }, [user, token])

  useEffect(() => {
    if (!selectedSessionId) {
      setStudents([])
      setMarks([])
      return
    }
    
    const fetchHistory = async () => {
      setLoading(true)
      try {
        const headers = getHeaders()
        
        const [stuRes, marksRes] = await Promise.all([
          fetch(`https://school-erp-7xl9.onrender.com/history/sessions/${selectedSessionId}/students`, { headers }),
          fetch(`https://school-erp-7xl9.onrender.com/history/sessions/${selectedSessionId}/marks`, { headers })
        ])
        
        if (stuRes.ok) setStudents(await stuRes.json())
        if (marksRes.ok) setMarks(await marksRes.json())
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchHistory()
  }, [selectedSessionId, token])

  if (user.role !== "admin") return <div>Access Denied</div>

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Session History</h2>
          <p className="text-sm text-slate-500">View read-only historical records from past academic sessions.</p>
        </div>
      </div>

      <Card className="shadow-sm border-slate-200/60 p-6">
        <div className="flex flex-col gap-2 max-w-sm">
          <label className="text-sm font-medium">Select Academic Session:</label>
          <select 
            className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
            value={selectedSessionId} 
            onChange={e => setSelectedSessionId(e.target.value)}
          >
            <option value="" disabled>Select a session...</option>
            {sessions.map(s => (
              <option key={s.id} value={s.id}>{s.name} ({new Date(s.start_date).getFullYear()} - {new Date(s.end_date).getFullYear()}) {s.is_active ? "(Active)" : ""}</option>
            ))}
          </select>
        </div>
      </Card>

      {selectedSessionId && (
        <div className="flex flex-col gap-4">
          <div className="flex border-b border-slate-200">
            <button
              onClick={() => setActiveTab("students")}
              className={`px-4 py-2 font-medium text-sm border-b-2 ${activeTab === 'students' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            >
              <div className="flex items-center gap-2"><Users className="h-4 w-4" /> Enrolled Students</div>
            </button>
            <button
              onClick={() => setActiveTab("marks")}
              className={`px-4 py-2 font-medium text-sm border-b-2 ${activeTab === 'marks' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            >
              <div className="flex items-center gap-2"><Award className="h-4 w-4" /> Marks & Grades</div>
            </button>
          </div>

          {activeTab === 'students' && (
            <Card className="shadow-sm border-slate-200/60">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                <CardTitle className="text-lg">Historical Enrollments</CardTitle>
                <CardDescription>All students enrolled during this session.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-16">ID</TableHead>
                      <TableHead>Student ID</TableHead>
                      <TableHead>Class ID</TableHead>
                      <TableHead>Roll Number</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={4} className="text-center h-24 text-slate-500">Loading...</TableCell></TableRow>
                    ) : students.length === 0 ? (
                      <TableRow><TableCell colSpan={4} className="text-center h-24 text-slate-500">No enrollments found for this session.</TableCell></TableRow>
                    ) : (
                      students.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell className="font-medium text-slate-600">{row.id}</TableCell>
                          <TableCell>{row.student_id}</TableCell>
                          <TableCell>{row.class_id}</TableCell>
                          <TableCell>{row.roll_number}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {activeTab === 'marks' && (
            <Card className="shadow-sm border-slate-200/60">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                <CardTitle className="text-lg">Historical Marks</CardTitle>
                <CardDescription>Academic performance records for this session.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-16">ID</TableHead>
                      <TableHead>Student ID</TableHead>
                      <TableHead>Subject ID</TableHead>
                      <TableHead>Exam Type</TableHead>
                      <TableHead>Marks</TableHead>
                      <TableHead>Comments</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={6} className="text-center h-24 text-slate-500">Loading...</TableCell></TableRow>
                    ) : marks.length === 0 ? (
                      <TableRow><TableCell colSpan={6} className="text-center h-24 text-slate-500">No marks found for this session.</TableCell></TableRow>
                    ) : (
                      marks.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell className="font-medium text-slate-600">{row.id}</TableCell>
                          <TableCell>{row.student_id}</TableCell>
                          <TableCell>{row.subject_id}</TableCell>
                          <TableCell>{row.exam_type}</TableCell>
                          <TableCell className="font-semibold">{row.marks}</TableCell>
                          <TableCell className="text-slate-500">{row.comments || '-'}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}

export default SessionHistory
