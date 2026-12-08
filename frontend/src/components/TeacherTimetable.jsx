import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import TimetableViewer from "./TimetableViewer"
import { CalendarDays } from "lucide-react"

const TeacherTimetable = () => {
  const { user, token } = useOutletContext()
  const [classes, setClasses] = useState([])
  const [selectedClassId, setSelectedClassId] = useState("")
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user.role !== "teacher" && user.role !== "admin") return
    fetchClasses()
  }, [user])

  const fetchClasses = async () => {
    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/classes/", {
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setClasses(data)
        if (data.length > 0) {
          // Select first class by default if none selected
          setSelectedClassId(data[0].id.toString())
        }
      }
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    if (selectedClassId) {
      fetchTimetable(selectedClassId)
    }
  }, [selectedClassId])

  const fetchTimetable = async (classId) => {
    setLoading(true)
    try {
      const res = await fetch(`https://school-erp-7xl9.onrender.com/timetable/class/${classId}`, {
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) {
        setSlots(await res.json())
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (user.role !== "teacher" && user.role !== "admin") return <div>Access Denied</div>

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
            <CalendarDays className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Class Timetables</h2>
            <p className="text-sm text-slate-500">Select a class to view its schedule.</p>
          </div>
        </div>
        
        {classes.length > 0 && (
          <div className="w-64">
            <select
              className="flex h-10 w-full rounded-md border border-slate-300/60 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40 shadow-sm"
              value={selectedClassId}
              onChange={e => setSelectedClassId(e.target.value)}
            >
              <option value="" disabled>Select a class</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} (Grade {c.grade} - Section {c.section})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      
      {classes.length === 0 ? (
        <div className="p-8 text-center text-slate-500 bg-white rounded-xl shadow-sm border border-slate-200/60">
          No classes available in the system.
        </div>
      ) : loading ? (
        <div className="p-8 text-center text-slate-500">Loading timetable...</div>
      ) : (
        <TimetableViewer slots={slots} />
      )}
    </div>
  )
}

export default TeacherTimetable
