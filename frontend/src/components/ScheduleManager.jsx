import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { Button } from "./ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose } from "./ui/sheet"
import { Plus, Clock, BookOpen } from "lucide-react"

const ScheduleManager = () => {
  const { user, token } = useOutletContext()
  const [classes, setClasses] = useState([])
  const [teachers, setTeachers] = useState([])
  const [subjects, setSubjects] = useState([])
  
  const [selectedClassId, setSelectedClassId] = useState("")
  const [schedule, setSchedule] = useState([])
  const [loadingSchedule, setLoadingSchedule] = useState(false)
  
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [newAssignment, setNewAssignment] = useState({
    teacher_id: "",
    subject_id: ""
  })

  useEffect(() => {
    if (user.role !== "admin") return
    
    const fetchData = async () => {
      try {
        const headers = { "Authorization": `Bearer ${token}` }
        
        const [clsRes, usrRes, subRes] = await Promise.all([
          fetch("https://school-erp-7xl9.onrender.com/classes/", { headers }),
          fetch("https://school-erp-7xl9.onrender.com/users/", { headers }),
          fetch("https://school-erp-7xl9.onrender.com/subjects/", { headers }).catch(() => ({ ok: true, json: () => [] })) // Fallback if no endpoint
        ])
        
        if (clsRes.ok) setClasses(await clsRes.json())
        if (usrRes.ok) {
          const allUsers = await usrRes.json()
          setTeachers(allUsers.filter(u => u.role === "teacher"))
        }
        if (subRes.ok) {
          const s = await subRes.json()
          setSubjects(s)
        }
      } catch (err) {
        console.error(err)
      }
    }
    fetchData()
  }, [user, token])

  useEffect(() => {
    if (!selectedClassId) {
      setSchedule([])
      return
    }
    fetchSchedule()
  }, [selectedClassId])

  const fetchSchedule = async () => {
    setLoadingSchedule(true)
    try {
      const res = await fetch(`https://school-erp-7xl9.onrender.com/schedule/class/${selectedClassId}`, {
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) {
        setSchedule(await res.json())
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingSchedule(false)
    }
  }

  const handleAssign = async (e) => {
    e.preventDefault()
    if (!selectedClassId) return
    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/schedule/assign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          class_id: parseInt(selectedClassId, 10),
          teacher_id: parseInt(newAssignment.teacher_id, 10),
          subject_id: parseInt(newAssignment.subject_id, 10)
        })
      })
      if (res.ok) {
        setIsSheetOpen(false)
        setNewAssignment({ teacher_id: "", subject_id: "" })
        fetchSchedule()
      } else {
        const err = await res.json()
        alert(err.detail || "Error assigning schedule")
      }
    } catch (err) {
      console.error(err)
    }
  }

  const getTeacherName = (id) => {
    const t = teachers.find(t => t.id === id)
    return t ? `${t.first_name} ${t.last_name}` : `Teacher #${id}`
  }

  const getSubjectName = (id) => {
    const s = subjects.find(s => s.id === id)
    return s ? s.name : `Subject #${id}`
  }

  if (user.role !== "admin") return <div>Access Denied</div>

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Schedule Manager</h2>
          <p className="text-sm text-slate-500">Manage class schedules and teacher assignments.</p>
        </div>
        {selectedClassId && (
          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm gap-2">
                <Plus className="h-4 w-4" /> Assign Subject
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Assign Subject to Teacher</SheetTitle>
                <SheetDescription>Select a subject and the teacher for this class.</SheetDescription>
              </SheetHeader>
              <form onSubmit={handleAssign} className="flex flex-col gap-4 mt-6">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Subject</label>
                  <select 
                    required
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={newAssignment.subject_id}
                    onChange={e => setNewAssignment({...newAssignment, subject_id: e.target.value})}
                  >
                    <option value="" disabled>Select Subject...</option>
                    {subjects.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Teacher</label>
                  <select 
                    required
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={newAssignment.teacher_id}
                    onChange={e => setNewAssignment({...newAssignment, teacher_id: e.target.value})}
                  >
                    <option value="" disabled>Select Teacher...</option>
                    {teachers.map(t => (
                      <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>
                    ))}
                  </select>
                </div>
                <SheetFooter className="mt-4">
                  <SheetClose asChild>
                    <Button variant="outline" type="button">Cancel</Button>
                  </SheetClose>
                  <Button type="submit" className="bg-blue-600 text-white hover:bg-blue-700">Save Assignment</Button>
                </SheetFooter>
              </form>
            </SheetContent>
          </Sheet>
        )}
      </div>

      <div className="flex gap-4 items-center">
        <label className="text-sm font-medium whitespace-nowrap">Select Class:</label>
        <select 
          className="flex h-10 w-full max-w-sm rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
          value={selectedClassId} 
          onChange={e => setSelectedClassId(e.target.value)}
        >
          <option value="" disabled>Select a class...</option>
          {classes.map(c => (
            <option key={c.id} value={c.id}>{c.name} (Grade {c.grade}-{c.section})</option>
          ))}
        </select>
      </div>

      {selectedClassId && (
        <Card className="shadow-sm border-slate-200/60">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-lg">Class Schedule</CardTitle>
            </div>
            <CardDescription>Subjects and assigned teachers for the selected class.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-16">ID</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Teacher</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingSchedule ? (
                  <TableRow><TableCell colSpan={3} className="text-center h-24 text-slate-500">Loading schedule...</TableCell></TableRow>
                ) : schedule.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="text-center h-24 text-slate-500">No subjects assigned for this class.</TableCell></TableRow>
                ) : (
                  schedule.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium text-slate-600">{row.id}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-4 w-4 text-blue-500" />
                          <span className="font-medium">{getSubjectName(row.subject_id)}</span>
                        </div>
                      </TableCell>
                      <TableCell>{getTeacherName(row.teacher_id)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default ScheduleManager
