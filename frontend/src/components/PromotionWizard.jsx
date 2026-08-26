import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Button } from "./ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "./ui/table"

const PromotionWizard = () => {
  const { token } = useOutletContext()
  const [sessions, setSessions] = useState([])
  
  const [sourceSessionId, setSourceSessionId] = useState("")
  const [targetSessionId, setTargetSessionId] = useState("")
  
  const [students, setStudents] = useState([])
  const [loadingStudents, setLoadingStudents] = useState(false)
  const [promotions, setPromotions] = useState({})
  const [submitStatus, setSubmitStatus] = useState(null)

  useEffect(() => {
    fetch("http://localhost:8000/sessions/", {
      headers: { "Authorization": `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => setSessions(Array.isArray(data) ? data : []))
    .catch(console.error)
  }, [token])

  useEffect(() => {
    if (sourceSessionId) {
      setLoadingStudents(true)
      fetch(`http://localhost:8000/sessions/${sourceSessionId}/students`, {
        headers: { "Authorization": `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => {
        const studentList = Array.isArray(data) ? data : []
        setStudents(studentList)
        
        // Default all to promote
        const initialPromotions = {}
        studentList.forEach(s => {
          initialPromotions[s.id] = "promote"
        })
        setPromotions(initialPromotions)
        setLoadingStudents(false)
      })
      .catch(err => {
        console.error(err)
        setLoadingStudents(false)
      })
    } else {
      setStudents([])
    }
  }, [sourceSessionId, token])

  const handleToggle = (studentId) => {
    setPromotions(prev => ({
      ...prev,
      [studentId]: prev[studentId] === "promote" ? "repeat" : "promote"
    }))
  }

  const handleExecute = async () => {
    if (!sourceSessionId || !targetSessionId) {
      alert("Please select both source and target sessions.")
      return
    }

    const payload = {
      source_session_id: sourceSessionId,
      target_session_id: targetSessionId,
      promotions: Object.entries(promotions).map(([student_id, action]) => ({
        student_id,
        action
      }))
    }

    try {
      setSubmitStatus("loading")
      const res = await fetch("http://localhost:8000/sessions/promote", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        setSubmitStatus("success")
        setTimeout(() => setSubmitStatus(null), 3000)
      } else {
        const error = await res.json()
        alert(error.detail || "Error promoting students")
        setSubmitStatus(null)
      }
    } catch (err) {
      console.error(err)
      setSubmitStatus(null)
    }
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Promote Students</h2>
        <p className="text-sm text-slate-500">Transition students to the next academic session.</p>
      </div>

      <Card className="shadow-sm border-slate-200/60 max-w-2xl">
        <CardHeader>
          <CardTitle className="text-lg">Step 1: Select Sessions</CardTitle>
          <CardDescription>Choose the source and target academic sessions.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">Source Session</label>
              <select 
                className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
                value={sourceSessionId}
                onChange={e => setSourceSessionId(e.target.value)}
              >
                <option value="">Select session...</option>
                {sessions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">Target Session</label>
              <select 
                className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
                value={targetSessionId}
                onChange={e => setTargetSessionId(e.target.value)}
              >
                <option value="">Select session...</option>
                {sessions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {sourceSessionId && (
        <Card className="shadow-sm border-slate-200/60">
          <CardHeader>
            <CardTitle className="text-lg">Step 2: Review & Promote</CardTitle>
            <CardDescription>Verify students to promote or repeat.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {loadingStudents ? (
              <div className="p-8 text-center text-slate-500">Loading students...</div>
            ) : students.length === 0 ? (
              <div className="p-8 text-center text-slate-500">No students found in this session.</div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Current Class</TableHead>
                      <TableHead className="text-center">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map(student => (
                      <TableRow key={student.id}>
                        <TableCell className="font-medium">{student.first_name} {student.last_name}</TableCell>
                        <TableCell>{student.email}</TableCell>
                        <TableCell>{student.class_name || '-'}</TableCell>
                        <TableCell className="text-center">
                          <button
                            onClick={() => handleToggle(student.id)}
                            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                              promotions[student.id] === 'promote' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {promotions[student.id] === 'promote' ? 'Promote' : 'Repeat'}
                          </button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                
                <div className="p-4 border-t flex justify-end items-center gap-4 bg-slate-50">
                  {submitStatus === "success" && <span className="text-green-600 text-sm font-medium">Promotion executed successfully!</span>}
                  <Button 
                    onClick={handleExecute} 
                    disabled={!targetSessionId || submitStatus === "loading"}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Execute Promotion
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default PromotionWizard
