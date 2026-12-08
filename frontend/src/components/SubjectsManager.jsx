import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose } from "./ui/sheet"
import { Trash2, Edit2, BookOpen, Plus } from "lucide-react"

const SubjectsManager = () => {
  const { user, token } = useOutletContext()
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [newSubject, setNewSubject] = useState({ name: "" })
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [editingId, setEditingId] = useState(null)

  useEffect(() => {
    if (user.role !== "admin") return
    fetchSubjects()
  }, [user])

  const fetchSubjects = async () => {
    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/subjects/", {
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) {
        setSubjects(await res.json())
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this subject?")) return
    try {
      const res = await fetch(`https://school-erp-7xl9.onrender.com/subjects/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) fetchSubjects()
    } catch (err) {
      console.error(err)
    }
  }

  const handleCreateOrUpdate = async (e) => {
    e.preventDefault()
    try {
      const url = editMode ? `https://school-erp-7xl9.onrender.com/subjects/${editingId}` : "https://school-erp-7xl9.onrender.com/subjects/"
      const method = editMode ? "PUT" : "POST"

      const res = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(newSubject)
      })
      if (res.ok) {
        resetForm()
        setIsSheetOpen(false)
        fetchSubjects()
      } else {
        const error = await res.json()
        alert(error.detail || "Error saving subject")
      }
    } catch (err) {
      console.error(err)
    }
  }

  const resetForm = () => {
    setNewSubject({ name: "" })
    setEditMode(false)
    setEditingId(null)
  }

  const handleEditClick = (row) => {
    setNewSubject({ name: row.name })
    setEditMode(true)
    setEditingId(row.id)
    setIsSheetOpen(true)
  }

  if (user.role !== "admin") return <div>Access Denied</div>

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Manage Subjects</h2>
          <p className="text-sm text-slate-500">View and manage subjects.</p>
        </div>
        <Sheet open={isSheetOpen} onOpenChange={(open) => {
          setIsSheetOpen(open)
          if (!open) resetForm()
        }}>
          <SheetTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm gap-2">
              <Plus className="h-4 w-4" /> Add Subject
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>{editMode ? "Edit Subject" : "Create New Subject"}</SheetTitle>
              <SheetDescription>{editMode ? "Update the details for this subject." : "Add a new academic subject to the system."}</SheetDescription>
            </SheetHeader>
            <form onSubmit={handleCreateOrUpdate} className="flex flex-col gap-4 mt-6">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Subject Name</label>
                <Input required value={newSubject.name} onChange={e => setNewSubject({...newSubject, name: e.target.value})} placeholder="e.g. Mathematics" />
              </div>
              <SheetFooter className="mt-4">
                <SheetClose asChild>
                  <Button variant="outline" type="button">Cancel</Button>
                </SheetClose>
                <Button type="submit" className="bg-blue-600 text-white hover:bg-blue-700">Save Subject</Button>
              </SheetFooter>
            </form>
          </SheetContent>
        </Sheet>
      </div>

      <Card className="shadow-sm border-slate-200/60">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
          <CardTitle className="text-lg">Subjects</CardTitle>
          <CardDescription>A list of all academic subjects.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-16">ID</TableHead>
                <TableHead>Subject Name</TableHead>
                <TableHead className="text-right pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={3} className="text-center h-24 text-slate-500">Loading...</TableCell></TableRow>
              ) : subjects.length === 0 ? (
                <TableRow><TableCell colSpan={3} className="text-center h-24 text-slate-500">No subjects found.</TableCell></TableRow>
              ) : (
                subjects.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium text-slate-600">{row.id}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-blue-500" />
                        <span className="font-medium">{row.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right pr-4">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-blue-600" onClick={() => handleEditClick(row)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-red-600" onClick={() => handleDelete(row.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export default SubjectsManager
