import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { CheckCircle, XCircle } from "lucide-react"
import { useSession } from "../context/SessionContext"

const TakeAttendance = () => {
  const { user } = useOutletContext()
  const { getHeaders, selectedSessionId } = useSession()
  const [classes, setClasses] = useState([])
  const [selectedClassId, setSelectedClassId] = useState("")
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0])
  const [students, setStudents] = useState([])
  const [attendance, setAttendance] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user.role !== "teacher") return
    fetchTeacherClasses()
  }, [user, selectedSessionId])

  useEffect(() => {
    if (selectedClassId && selectedDate) {
      fetchAttendance()
    } else {
      setStudents([])
      setAttendance({})
    }
  }, [selectedClassId, selectedDate, selectedSessionId])

  const fetchTeacherClasses = async () => {
    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/classes/", {
        headers: getHeaders()
      })
      if (res.ok) {
        const all = await res.json()
        const myClasses = all.filter(c => c.class_teacher_id === user.id)
        setClasses(myClasses)
        if (myClasses.length > 0) {
          setSelectedClassId(myClasses[0].id.toString())
        }
      }
    } catch (err) {
      console.error(err)
    }
  }

  const fetchAttendance = async () => {
    setLoading(true)
    try {
      const res = await fetch(`https://school-erp-7xl9.onrender.com/attendance/class/${selectedClassId}?date=${selectedDate}`, {
        headers: getHeaders()
      })
      if (res.ok) {
        const data = await res.json()
        const stuRes = await fetch(`https://school-erp-7xl9.onrender.com/classes/${selectedClassId}/students`, {
          headers: getHeaders()
        })
        let loadedStudents = []
        if (stuRes.ok) {
          loadedStudents = await stuRes.json()
          setStudents(loadedStudents)
        }

        if (data.length > 0) {
          const attMap = {}
          data.forEach(a => {
             const match = loadedStudents.find(s => s.student_profile?.id === a.student_profile_id)
             if (match) {
               attMap[match.id] = a.status
             }
          })
          setAttendance(attMap)
        } else {
          setAttendance({})
        }
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = (studentId, status) => {
    setAttendance(prev => ({ ...prev, [studentId]: status }))
  }

  const allPresent = students.length > 0 && students.every(s => attendance[s.id] === 'Present')

  const handleToggleAll = () => {
    const newAtt = {}
    students.forEach(s => {
      newAtt[s.id] = allPresent ? "Absent" : "Present"
    })
    setAttendance(newAtt)
  }

  const handleSave = async () => {
    try {
      const records = students.map(s => ({
        student_profile_id: s.student_profile?.id || s.id,
        status: attendance[s.id] || "Absent",
        remarks: null
      }))
      
      const payload = {
        date: selectedDate,
        records: records
      }

      const res = await fetch(`https://school-erp-7xl9.onrender.com/attendance/class/${selectedClassId}/bulk`, {
        method: "POST",
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        alert("Attendance saved successfully")
      } else {
        alert("Failed to save attendance")
      }
    } catch (err) {
      console.error(err)
    }
  }

  if (user.role !== "teacher") return <div>Access Denied</div>

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Take Attendance</h2>
        <p className="text-sm text-slate-500">Mark daily attendance for students in your assigned class.</p>
      </div>

      <div className="flex gap-4 items-center">
        <div className="flex flex-col gap-1 w-64">
          <label className="text-sm font-medium text-slate-700">Class</label>
          <select 
            className="flex h-10 w-full rounded-md border border-slate-300/60 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
          >
            <option value="" disabled>Select a class</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.name} ({c.grade}-{c.section})</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1 w-48">
          <label className="text-sm font-medium text-slate-700">Date</label>
          <Input 
            type="date" 
            value={selectedDate} 
            onChange={(e) => setSelectedDate(e.target.value)} 
          />
        </div>
      </div>

      {selectedClassId && selectedDate && (
        <Card className="shadow-sm border-slate-200/60">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 flex flex-row items-center justify-between py-4">
            <div>
              <CardTitle className="text-lg">Students List</CardTitle>
              <CardDescription>Mark attendance for the selected date.</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleToggleAll}>
                {allPresent ? (
                  <><XCircle className="w-4 h-4 mr-2 text-red-600" /> Mark All Absent</>
                ) : (
                  <><CheckCircle className="w-4 h-4 mr-2 text-green-600" /> Mark All Present</>
                )}
              </Button>
              <Button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700 text-white">
                Save Attendance
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-16">ID</TableHead>
                  <TableHead>Roll No</TableHead>
                  <TableHead>Reg No</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead className="text-right pr-6">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={5} className="text-center h-24 text-slate-500">Loading...</TableCell></TableRow>
                ) : students.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center h-24 text-slate-500">No students found.</TableCell></TableRow>
                ) : (
                  students.map(student => {
                    const isPresent = attendance[student.id] === 'Present';
                    return (
                      <TableRow key={student.id}>
                        <TableCell className="font-medium text-slate-600">{student.id}</TableCell>
                        <TableCell>{student.student_profile?.roll_number || '-'}</TableCell>
                        <TableCell>{student.student_profile?.registration_number || '-'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{student.first_name} {student.last_name}</span>
                            {student.student_profile?.registration_number && (
                              <span className="text-xs text-slate-500">({student.student_profile.registration_number})</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleStatusChange(student.id, 'Present')}
                              className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${isPresent ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                            >
                              Present
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(student.id, 'Absent')}
                              className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${!isPresent ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                            >
                              Absent
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default TakeAttendance
