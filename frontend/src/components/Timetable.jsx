import React from "react"
import { useOutletContext } from "react-router-dom"
import MyTimetable from "./MyTimetable"
import TeacherTimetable from "./TeacherTimetable"

const Timetable = () => {
  const { user } = useOutletContext()

  if (user.role === "student") {
    return <MyTimetable />
  }

  if (user.role === "teacher" || user.role === "admin") {
    return <TeacherTimetable />
  }

  return <div>Access Denied</div>
}

export default Timetable
