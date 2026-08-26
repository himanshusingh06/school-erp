import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose } from "./ui/sheet"
import { Trash2, Edit2, GraduationCap, Plus, CalendarDays, Settings as SettingsIcon } from "lucide-react"

const ClassesManager = () => {
  const { user, token } = useOutletContext()
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [newClass, setNewClass] = useState({ name: "", grade: "", section: "" })
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [timetableClass, setTimetableClass] = useState(null)
  const [timetableSlots, setTimetableSlots] = useState([])
  const [subjects, setSubjects] = useState([])
  const [teachers, setTeachers] = useState([])
  const [isTimetableSheetOpen, setIsTimetableSheetOpen] = useState(false)
  const [newSlot, setNewSlot] = useState({ day_of_week: "Monday", start_time: "08:00", end_time: "09:00", subject_id: "", teacher_id: "" })

  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [settingsClass, setSettingsClass] = useState(null)
  const [students, setStudents] = useState([])
  const [selectedStudents, setSelectedStudents] = useState([])
  const [selectedTeacher, setSelectedTeacher] = useState("")

  useEffect(() => {
    if (user.role !== "admin" && user.role !== "teacher") return
    fetchClasses()
    fetchSubjectsAndTeachers()
  }, [user])

  const fetchSubjectsAndTeachers = async () => {
    try {
      const subsRes = await fetch("http://localhost:8000/subjects/", { headers: { "Authorization": `Bearer ${token}` } })
      if (subsRes.ok) setSubjects(await subsRes.json())

      if (user.role === "admin") {
        const teachRes = await fetch("http://localhost:8000/users/?role=teacher", { headers: { "Authorization": `Bearer ${token}` } })
        if (teachRes.ok) {
          const allUsers = await teachRes.json()
          setTeachers(allUsers.filter(u => u.role === "teacher"))
        }
      }
    } catch (err) {
      console.error(err)
    }
  }

  const fetchClasses = async () => {
    try {
      const res = await fetch("http://localhost:8000/classes/", {
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) {
        setClasses(await res.json())
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this class?")) return
    try {
      const res = await fetch(`http://localhost:8000/classes/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) fetchClasses()
    } catch (err) {
      console.error(err)
    }
  }

  const handleCreateOrUpdate = async (e) => {
    e.preventDefault()
    try {
      const url = editMode ? `http://localhost:8000/classes/${editingId}` : "http://localhost:8000/classes/"
      const method = editMode ? "PUT" : "POST"

      const res = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(newClass)
      })
      if (res.ok) {
        resetForm()
        setIsSheetOpen(false)
        fetchClasses()
      } else {
        const error = await res.json()
        alert(error.detail || "Error saving class")
      }
    } catch (err) {
      console.error(err)
    }
  }

  const resetForm = () => {
    setNewClass({ name: "", grade: "", section: "" })
    setEditMode(false)
    setEditingId(null)
  }

  const handleEditClick = (row) => {
    setNewClass({ name: row.name, grade: row.grade, section: row.section })
    setEditMode(true)
    setEditingId(row.id)
    setIsSheetOpen(true)
  }

  const openTimetable = async (row) => {
    setTimetableClass(row)
    setIsTimetableSheetOpen(true)
    fetchTimetableSlots(row.id)
  }

  const fetchTimetableSlots = async (classId) => {
    try {
      const res = await fetch(`http://localhost:8000/timetable/class/${classId}`, {
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) setTimetableSlots(await res.json())
    } catch (err) {
      console.error(err)
    }
  }

  const handleAddSlot = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        class_id: timetableClass.id,
        day_of_week: newSlot.day_of_week,
        start_time: newSlot.start_time,
        end_time: newSlot.end_time,
        subject_id: parseInt(newSlot.subject_id),
        teacher_id: parseInt(newSlot.teacher_id)
      }
      const res = await fetch("http://localhost:8000/timetable/", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        fetchTimetableSlots(timetableClass.id)
        setNewSlot({ day_of_week: "Monday", start_time: "08:00", end_time: "09:00", subject_id: "", teacher_id: "" })
      } else {
        const error = await res.json()
        alert(error.detail || "Error adding slot")
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleDeleteSlot = async (slotId) => {
    if (!confirm("Delete this slot?")) return
    try {
      const res = await fetch(`http://localhost:8000/timetable/${slotId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) fetchTimetableSlots(timetableClass.id)
    } catch (err) {
      console.error(err)
    }
  }

  const openSettings = async (row) => {
    setSettingsClass(row)
    setIsSettingsOpen(true)
    setSelectedTeacher(row.class_teacher_id || "")
    
    try {
      const res = await fetch(`http://localhost:8000/classes/grade/${row.grade}/students`, {
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setStudents(data)
        
        // Find students whose class matches this classroom to check the checkbox
        const currentEnrolled = data.filter(s => s.class_name === `${row.grade}-${row.section}`)
        setSelectedStudents(currentEnrolled.map(s => s.id))
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleAppointTeacher = async (e) => {
    e.preventDefault()
    if (!selectedTeacher) return
    try {
      let res = await fetch(`http://localhost:8000/classes/${settingsClass.id}/teacher?teacher_id=${selectedTeacher}`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (!res.ok) {
        res = await fetch(`http://localhost:8000/classes/${settingsClass.id}/teacher`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
          body: JSON.stringify({ teacher_id: parseInt(selectedTeacher) })
        })
      }
      if (res.ok) {
        alert("Class teacher appointed successfully")
        fetchClasses()
      } else {
        alert("Failed to appoint teacher")
      }
    } catch(err) {
      console.error(err)
    }
  }

  const handleEnrollStudents = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`http://localhost:8000/classes/${settingsClass.id}/assign-section`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({
          student_profile_ids: selectedStudents,
          class_id: settingsClass.id
        })
      })
      if (res.ok) {
        alert("Students assigned to section successfully")
        fetchClasses()
        
        // Refresh settings sheet to show updated sections
        const studentsRes = await fetch(`http://localhost:8000/classes/grade/${settingsClass.grade}/students`, {
          headers: { "Authorization": `Bearer ${token}` }
        })
        if (studentsRes.ok) {
          const data = await studentsRes.json()
          setStudents(data)
          const currentEnrolled = data.filter(s => s.class_name === `${settingsClass.grade}-${settingsClass.section}`)
          setSelectedStudents(currentEnrolled.map(s => s.id))
        }
      } else {
        const error = await res.json()
        alert(error.detail || "Failed to assign students")
      }
    } catch(err) {
      console.error(err)
    }
  }

  const toggleStudent = (id) => {
    if (selectedStudents.includes(id)) {
      setSelectedStudents(selectedStudents.filter(s => s !== id))
    } else {
      setSelectedStudents([...selectedStudents, id])
    }
  }

  const getSectionDisplay = (student) => {
    if (!student.class_name) return "Unassigned"
    const parts = student.class_name.split("-")
    if (parts.length > 1) {
      return `Section ${parts[1]}`
    }
    return student.class_name
  }

  if (user.role !== "admin" && user.role !== "teacher") return <div>Access Denied</div>

  const isAdmin = user.role === "admin"

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Manage Classes</h2>
          <p className="text-sm text-slate-500">View and manage classrooms.</p>
        </div>

        {isAdmin && (
          <Sheet open={isSheetOpen} onOpenChange={(open) => {
            setIsSheetOpen(open)
            if (!open) resetForm()
          }}>
            <SheetTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm gap-2">
                <Plus className="h-4 w-4" /> Add Class
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>{editMode ? "Edit Class" : "Create New Class"}</SheetTitle>
                <SheetDescription>{editMode ? "Update the details for this classroom." : "Add a new academic classroom to the system."}</SheetDescription>
              </SheetHeader>
              <form onSubmit={handleCreateOrUpdate} className="flex flex-col gap-4 mt-6">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Class Name</label>
                  <Input required value={newClass.name} onChange={e => setNewClass({...newClass, name: e.target.value})} placeholder="e.g. 10th Grade Science" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Grade</label>
                  <Input required value={newClass.grade} onChange={e => setNewClass({...newClass, grade: e.target.value})} placeholder="e.g. 10" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Section</label>
                  <Input required value={newClass.section} onChange={e => setNewClass({...newClass, section: e.target.value})} placeholder="e.g. A" />
                </div>
                <SheetFooter className="mt-4">
                  <SheetClose asChild>
                    <Button variant="outline" type="button">Cancel</Button>
                  </SheetClose>
                  <Button type="submit" className="bg-blue-600 text-white hover:bg-blue-700">Save Class</Button>
                </SheetFooter>
              </form>
            </SheetContent>
          </Sheet>
        )}

        <Sheet open={isTimetableSheetOpen} onOpenChange={setIsTimetableSheetOpen}>
          <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Manage Timetable</SheetTitle>
              <SheetDescription>
                {timetableClass ? `Editing timetable for ${timetableClass.name} (${timetableClass.grade}-${timetableClass.section})` : ""}
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6">
              <h3 className="font-medium mb-4">Current Slots</h3>
              <div className="space-y-3 mb-8">
                {timetableSlots.length === 0 ? (
                  <p className="text-sm text-slate-500">No timetable slots found.</p>
                ) : (
                  timetableSlots.map(slot => (
                    <div key={slot.id} className="flex items-center justify-between p-3 border rounded-md shadow-sm">
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">{slot.day_of_week} • {slot.start_time} - {slot.end_time}</span>
                        <span className="text-xs text-slate-500">{slot.subject?.name} • {slot.teacher?.first_name} {slot.teacher?.last_name}</span>
                      </div>
                      {isAdmin && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 hover:bg-red-50" onClick={() => handleDeleteSlot(slot.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </div>

              {isAdmin && (
                <>
                  <h3 className="font-medium mb-4 border-t pt-6">Add New Slot</h3>
                  <form onSubmit={handleAddSlot} className="flex flex-col gap-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium">Day of Week</label>
                        <select required className="flex h-10 w-full rounded-md border border-slate-300/60 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40"
                          value={newSlot.day_of_week} onChange={e => setNewSlot({...newSlot, day_of_week: e.target.value})}>
                          {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(day => (
                            <option key={day} value={day}>{day}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium">Start Time</label>
                        <Input required type="time" value={newSlot.start_time} onChange={e => setNewSlot({...newSlot, start_time: e.target.value})} />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium">End Time</label>
                        <Input required type="time" value={newSlot.end_time} onChange={e => setNewSlot({...newSlot, end_time: e.target.value})} />
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Subject</label>
                      <select required className="flex h-10 w-full rounded-md border border-slate-300/60 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40"
                        value={newSlot.subject_id} onChange={e => setNewSlot({...newSlot, subject_id: e.target.value})}>
                        <option value="" disabled>Select Subject</option>
                        {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Teacher</label>
                      <select required className="flex h-10 w-full rounded-md border border-slate-300/60 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40"
                        value={newSlot.teacher_id} onChange={e => setNewSlot({...newSlot, teacher_id: e.target.value})}>
                        <option value="" disabled>Select Teacher</option>
                        {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}
                      </select>
                    </div>
                    <Button type="submit" className="bg-blue-600 text-white hover:bg-blue-700 mt-2">Add Slot</Button>
                  </form>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
        
        <Sheet open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
          <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Class Settings</SheetTitle>
              <SheetDescription>
                {settingsClass ? `Manage teacher and students for ${settingsClass.name}` : ""}
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6">
              {isAdmin && (
                <>
                  <h3 className="font-medium mb-4 text-lg border-b pb-2">Appoint Class Teacher</h3>
                  <form onSubmit={handleAppointTeacher} className="flex flex-col gap-4 mb-8">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Class Teacher</label>
                      <select className="flex h-10 w-full rounded-md border border-slate-300/60 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40"
                        value={selectedTeacher} onChange={e => setSelectedTeacher(e.target.value)}>
                        <option value="" disabled>Select Teacher</option>
                        {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}
                      </select>
                    </div>
                    <Button type="submit" className="bg-blue-600 text-white hover:bg-blue-700 w-full">Save Teacher</Button>
                  </form>
                </>
              )}

              <h3 className="font-medium mb-4 text-lg border-b pb-2">Enroll Students</h3>
              <form onSubmit={handleEnrollStudents} className="flex flex-col gap-4">
                <div className="max-h-96 overflow-y-auto border rounded-md p-2 bg-slate-50/50 space-y-1">
                  {students.length === 0 ? (
                    <p className="text-sm text-slate-500 p-2">No students found for this grade.</p>
                  ) : (
                    students.map(student => (
                      <label key={student.id} className="flex items-center gap-3 p-2 hover:bg-slate-100 rounded cursor-pointer">
                        <input
                          type="checkbox"
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          checked={selectedStudents.includes(student.id)}
                          onChange={() => toggleStudent(student.id)}
                        />
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">{student.first_name} {student.last_name}</span>
                          <span className="text-xs text-slate-500">Reg No: {student.registration_number || "N/A"}</span>
                        </div>
                        <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 rounded-full text-slate-600 ml-auto">
                          {getSectionDisplay(student)}
                        </span>
                      </label>
                    ))
                  )}
                </div>
                <Button type="submit" className="bg-blue-600 text-white hover:bg-blue-700 w-full">Save Enrolled Students</Button>
              </form>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <Card className="shadow-sm border-slate-200/60">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
          <CardTitle className="text-lg">Classes</CardTitle>
          <CardDescription>A list of all academic classes.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-16">ID</TableHead>
                <TableHead>Class Name</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Section</TableHead>
                <TableHead className="text-right pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="text-center h-24 text-slate-500">Loading...</TableCell></TableRow>
              ) : classes.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center h-24 text-slate-500">No classes found.</TableCell></TableRow>
              ) : (
                classes.map((row) => {
                  const canShowSettings = isAdmin || (user.role === "teacher" && row.class_teacher_id === user.id)
                  
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium text-slate-600">{row.id}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <GraduationCap className="h-4 w-4 text-blue-500" />
                          <span className="font-medium">{row.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>{row.grade}</TableCell>
                      <TableCell>{row.section}</TableCell>
                      <TableCell className="text-right pr-4">
                        <div className="flex justify-end gap-2">
                          {canShowSettings && (
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-blue-600" title="Class Settings" onClick={() => openSettings(row)}>
                              <SettingsIcon className="h-4 w-4" />
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-blue-600" title="Manage Timetable" onClick={() => openTimetable(row)}>
                            <CalendarDays className="h-4 w-4" />
                          </Button>
                          {isAdmin && (
                            <>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-blue-600" onClick={() => handleEditClick(row)}>
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-red-600" onClick={() => handleDelete(row.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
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
    </div>
  )
}

export default ClassesManager
