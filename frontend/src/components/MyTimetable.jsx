import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import TimetableViewer from "./TimetableViewer"
import { CalendarDays } from "lucide-react"

const MyTimetable = () => {
  const { user, token } = useOutletContext()
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user.role !== "student") return
    fetchProfileAndTimetable()
  }, [user, token])

  const fetchProfileAndTimetable = async () => {
    setLoading(true)
    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/students/my-profile", {
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) {
        const profile = await res.json()
        if (profile.class_name) {
          const classRes = await fetch("https://school-erp-7xl9.onrender.com/classes/", {
            headers: { "Authorization": `Bearer ${token}` }
          })
          if (classRes.ok) {
            const classes = await classRes.json()
            const myClass = classes.find(c => `${c.grade}-${c.section}` === profile.class_name)
            if (myClass) {
              fetchTimetable(myClass.id)
              return
            }
          }
        }
      }
    } catch (err) {
      console.error(err)
    }
    setLoading(false)
  }

  const fetchTimetable = async (classId) => {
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

  if (user.role !== "student") return <div>Access Denied</div>

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
          <CalendarDays className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">My Timetable</h2>
          <p className="text-sm text-slate-500">View your weekly class schedule.</p>
        </div>
      </div>
      
      {loading ? (
        <div className="p-8 text-center text-slate-500">Loading timetable...</div>
      ) : slots.length === 0 ? (
        <div className="p-8 text-center text-slate-500 bg-white rounded-xl shadow-sm border border-slate-200/60">
          You are not assigned to any class or there is no timetable yet.
        </div>
      ) : (
        <TimetableViewer slots={slots} />
      )}
    </div>
  )
}

export default MyTimetable
