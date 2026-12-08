import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card"
import { Badge } from "./ui/badge"

const MyAssignments = () => {
  const { token } = useOutletContext()
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("https://school-erp-7xl9.onrender.com/students/my-assignments", {
      headers: { "Authorization": `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setAssignments(Array.isArray(data) ? data : [])
      setLoading(false)
    })
    .catch(err => {
      console.error(err)
      setLoading(false)
    })
  }, [token])

  const getStatus = (dueDate) => {
    if (!dueDate) return { label: 'No Due Date', color: 'bg-slate-100 text-slate-700' }
    const due = new Date(dueDate)
    const now = new Date()
    const diffTime = due - now
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return { label: 'Overdue', color: 'bg-red-100 text-red-700' }
    if (diffDays <= 3) return { label: 'Due Soon', color: 'bg-amber-100 text-amber-700' }
    return { label: 'Upcoming', color: 'bg-green-100 text-green-700' }
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">My Assignments</h2>
        <p className="text-sm text-slate-500">Manage your coursework and tasks.</p>
      </div>

      {loading ? (
        <div className="text-slate-500">Loading assignments...</div>
      ) : assignments.length === 0 ? (
        <Card className="shadow-sm border-slate-200/60 bg-white p-8 text-center">
          <div className="text-slate-500">No assignments posted yet.</div>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {assignments.map(assignment => {
            const status = getStatus(assignment.due_date)
            return (
              <Card key={assignment.id} className="shadow-sm border-slate-200/60 flex flex-col">
                <CardHeader>
                  <div className="flex justify-between items-start gap-2">
                    <CardTitle className="text-lg text-slate-800 line-clamp-2">{assignment.title}</CardTitle>
                    <Badge variant="outline" className={`shrink-0 ${status.color} border-0`}>
                      {status.label}
                    </Badge>
                  </div>
                  <CardDescription className="text-slate-500 text-sm mt-1">
                    Due: {assignment.due_date ? new Date(assignment.due_date).toLocaleDateString() : 'N/A'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col">
                  <p className="text-sm text-slate-600 mb-4 flex-1">{assignment.description}</p>
                  <div className="text-xs text-slate-400 mt-auto pt-4 border-t">
                    Teacher: {assignment.teacher_name || 'N/A'}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default MyAssignments
