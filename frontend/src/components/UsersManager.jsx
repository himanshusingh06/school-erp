import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Input } from "./ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose } from "./ui/sheet"
import { Trash2, Edit2, Plus } from "lucide-react"

const UsersManager = () => {
  const { user, token } = useOutletContext()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [newUser, setNewUser] = useState({ first_name: "", last_name: "", email: "", password: "", role: "student" })
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [editingId, setEditingId] = useState(null)

  useEffect(() => {
    if (user.role !== "admin") return
    fetchUsers()
  }, [user])

  const fetchUsers = async () => {
    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/users/", {
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) {
        setUsers(await res.json())
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this user?")) return
    try {
      const res = await fetch(`https://school-erp-7xl9.onrender.com/users/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) fetchUsers()
    } catch (err) {
      console.error(err)
    }
  }

  const handleCreateOrUpdate = async (e) => {
    e.preventDefault()
    
    // Clean up payload (don't send empty password on update)
    const payload = { ...newUser }
    if (editMode && !payload.password) {
      delete payload.password
    }

    try {
      const url = editMode ? `https://school-erp-7xl9.onrender.com/users/${editingId}` : "https://school-erp-7xl9.onrender.com/users/"
      const method = editMode ? "PUT" : "POST"

      const res = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        resetForm()
        setIsSheetOpen(false)
        fetchUsers()
      } else {
        const error = await res.json()
        alert(error.detail || "Error saving user")
      }
    } catch (err) {
      console.error(err)
    }
  }

  const resetForm = () => {
    setNewUser({ first_name: "", last_name: "", email: "", password: "", role: "student" })
    setEditMode(false)
    setEditingId(null)
  }

  const handleEditClick = (row) => {
    setNewUser({ first_name: row.first_name, last_name: row.last_name, email: row.email, password: "", role: row.role })
    setEditMode(true)
    setEditingId(row.id)
    setIsSheetOpen(true)
  }

  if (user.role !== "admin") return <div>Access Denied</div>

  const statusVariant = (role) => {
    switch (role.toLowerCase()) {
      case "admin": return "destructive"
      case "teacher": return "default"
      case "student": return "secondary"
      default: return "outline"
    }
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Manage Users</h2>
          <p className="text-sm text-slate-500">View and manage system records.</p>
        </div>
        <Sheet open={isSheetOpen} onOpenChange={(open) => {
          setIsSheetOpen(open)
          if (!open) resetForm()
        }}>
          <SheetTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm gap-2">
              <Plus className="h-4 w-4" /> Add User
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>{editMode ? "Edit User" : "Create New User"}</SheetTitle>
              <SheetDescription>{editMode ? "Update the details for this user." : "Register a new student, teacher, or parent."}</SheetDescription>
            </SheetHeader>
            <form onSubmit={handleCreateOrUpdate} className="flex flex-col gap-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">First Name</label>
                  <Input required value={newUser.first_name} onChange={e => setNewUser({...newUser, first_name: e.target.value})} placeholder="John" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Last Name</label>
                  <Input required value={newUser.last_name} onChange={e => setNewUser({...newUser, last_name: e.target.value})} placeholder="Doe" />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Email Address</label>
                <Input required type="email" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} placeholder="john@example.com" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Password {editMode && "(Leave blank to keep)"}</label>
                <Input required={!editMode} type="password" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} placeholder="••••••••" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Role</label>
                <select 
                  className="flex h-10 w-full rounded-md border border-slate-300/60 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40"
                  value={newUser.role} 
                  onChange={e => setNewUser({...newUser, role: e.target.value})}
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="parent">Parent</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <SheetFooter className="mt-4">
                <SheetClose asChild>
                  <Button variant="outline" type="button">Cancel</Button>
                </SheetClose>
                <Button type="submit" className="bg-blue-600 text-white hover:bg-blue-700">Save User</Button>
              </SheetFooter>
            </form>
          </SheetContent>
        </Sheet>
      </div>

      <Card className="shadow-sm border-slate-200/60">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
          <CardTitle className="text-lg">System Users</CardTitle>
          <CardDescription>A list of all users registered in the database.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-16">ID</TableHead>
                <TableHead>First Name</TableHead>
                <TableHead>Last Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Registration No</TableHead>
                <TableHead>Roll No</TableHead>
                <TableHead className="text-right pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center h-24 text-slate-500">Loading...</TableCell></TableRow>
              ) : users.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center h-24 text-slate-500">No users found.</TableCell></TableRow>
              ) : (
                users.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium text-slate-600">{row.id}</TableCell>
                    <TableCell>{row.first_name}</TableCell>
                    <TableCell>{row.last_name}</TableCell>
                    <TableCell className="text-slate-500">{row.email}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(row.role)} className="shadow-sm">{row.role}</Badge>
                    </TableCell>
                    <TableCell className="text-slate-500 text-sm">
                      {row.role === "student" ? (row.student_profile?.registration_number || "-") : "-"}
                    </TableCell>
                    <TableCell className="text-slate-500 text-sm">
                      {row.role === "student" ? (row.student_profile?.roll_number || "-") : "-"}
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

export default UsersManager
