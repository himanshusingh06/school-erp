import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent } from "./ui/card"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "./ui/table"

const MyStudents = () => {
  const { token } = useOutletContext()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("https://school-erp-7xl9.onrender.com/teachers/my-students", {
      headers: { "Authorization": `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setStudents(Array.isArray(data) ? data : [])
      setLoading(false)
    })
    .catch(err => {
      console.error(err)
      setLoading(false)
    })
  }, [token])

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">My Students</h2>
        <p className="text-sm text-slate-500">List of students across all your classes.</p>
      </div>

      <Card className="shadow-sm border-slate-200/60 overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Loading students...</div>
          ) : students.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No students found.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Class</TableHead>
                  <TableHead>Roll No</TableHead>
                  <TableHead>Registration No</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map(student => (
                  <TableRow key={student.id}>
                    <TableCell className="font-medium">{student.class_name || '-'}</TableCell>
                    <TableCell className="text-slate-600">{student.roll_number || '-'}</TableCell>
                    <TableCell className="text-slate-600">{student.registration_number || '-'}</TableCell>
                    <TableCell>{student.first_name} {student.last_name}</TableCell>
                    <TableCell className="text-slate-500">{student.email}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default MyStudents
