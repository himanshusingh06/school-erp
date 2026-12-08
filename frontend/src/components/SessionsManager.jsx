import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Button } from "./ui/button"
import { Card, CardContent } from "./ui/card"
import { Input } from "./ui/input"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "./ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "./ui/sheet"
import { Badge } from "./ui/badge"
import { useSession } from "../context/SessionContext"

const SessionsManager = () => {
  const { token } = useOutletContext()
  const { getHeaders } = useSession()
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [editingSession, setEditingSession] = useState(null)
  
  const [formData, setFormData] = useState({ name: "", start_date: "", end_date: "" })

  const fetchSessions = () => {
    setLoading(true)
    fetch("https://school-erp-7xl9.onrender.com/sessions/", {
      headers: getHeaders()
    })
    .then(res => res.json())
    .then(data => {
      setSessions(Array.isArray(data) ? data : [])
      setLoading(false)
    })
    .catch(err => {
      console.error(err)
      setLoading(false)
    })
  }

  useEffect(() => {
    fetchSessions()
  }, [token])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const method = editingSession ? "PUT" : "POST"
    const url = editingSession 
      ? `https://school-erp-7xl9.onrender.com/sessions/${editingSession.id}` 
      : "https://school-erp-7xl9.onrender.com/sessions/"

    try {
      const res = await fetch(url, {
        method,
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(formData)
      })
      if (res.ok) {
        setIsSheetOpen(false)
        fetchSessions()
      } else {
        const error = await res.json()
        alert(error.detail || "Error saving session")
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleActivate = async (id) => {
    try {
      const res = await fetch(`https://school-erp-7xl9.onrender.com/sessions/${id}/activate`, {
        method: "POST",
        headers: getHeaders()
      })
      if (res.ok) {
        fetchSessions()
      } else {
        const error = await res.json()
        alert(error.detail || "Error activating session")
      }
    } catch (err) {
      console.error(err)
    }
  }

  const openCreate = () => {
    setEditingSession(null)
    setFormData({ name: "", start_date: "", end_date: "" })
    setIsSheetOpen(true)
  }

  const openEdit = (session) => {
    setEditingSession(session)
    setFormData({ 
      name: session.name, 
      start_date: session.start_date ? session.start_date.split('T')[0] : "", 
      end_date: session.end_date ? session.end_date.split('T')[0] : "" 
    })
    setIsSheetOpen(true)
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-end">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Academic Sessions</h2>
          <p className="text-sm text-slate-500">Manage academic years and terms.</p>
        </div>
        <Button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700 text-white">
          Create Session
        </Button>
      </div>

      <Card className="shadow-sm border-slate-200/60 overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Loading sessions...</div>
          ) : sessions.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No sessions found. Create one to get started.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Session Name</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map(session => (
                  <TableRow key={session.id}>
                    <TableCell className="font-medium">{session.name}</TableCell>
                    <TableCell>{session.start_date ? new Date(session.start_date).toLocaleDateString() : '-'}</TableCell>
                    <TableCell>{session.end_date ? new Date(session.end_date).toLocaleDateString() : '-'}</TableCell>
                    <TableCell>
                      {session.is_active ? (
                        <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-0">Active</Badge>
                      ) : (
                        <Badge variant="outline" className="text-slate-500 border-slate-200">Inactive</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {!session.is_active && (
                          <Button variant="outline" size="sm" onClick={() => handleActivate(session.id)}>
                            Activate
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={() => openEdit(session)}>
                          Edit
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{editingSession ? "Edit Session" : "Create Session"}</SheetTitle>
            <SheetDescription>
              {editingSession ? "Update session details." : "Add a new academic session."}
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-6">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">Session Name</label>
              <Input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g., 2023-2024" />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">Start Date</label>
              <Input type="date" required value={formData.start_date} onChange={e => setFormData({...formData, start_date: e.target.value})} />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">End Date</label>
              <Input type="date" required value={formData.end_date} onChange={e => setFormData({...formData, end_date: e.target.value})} />
            </div>
            <Button type="submit" className="mt-4 bg-blue-600 hover:bg-blue-700 text-white w-full">
              {editingSession ? "Update Session" : "Create Session"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}

export default SessionsManager
