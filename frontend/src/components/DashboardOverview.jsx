import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card"
import { Input } from "./ui/input"
import { Button } from "./ui/button"
import NoticeBoard from "./NoticeBoard"
import { useSession } from "../context/SessionContext"
import { Users, GraduationCap, Calendar, IndianRupee } from "lucide-react"

const DashboardOverview = () => {
  const { user } = useOutletContext()
  const { getHeaders, selectedSessionId } = useSession()
  
  const [parentForm, setParentForm] = useState({ first_name: "", last_name: "", email: "", password: "" })
  const [linkedParent, setLinkedParent] = useState(null)
  const [isEditingParent, setIsEditingParent] = useState(false)
  const [editParentForm, setEditParentForm] = useState({ first_name: "", last_name: "", email: "", phone: "" })
  
  const [children, setChildren] = useState([])
  const [loading, setLoading] = useState(false)
  const [adminStats, setAdminStats] = useState({ users: 0, classes: 0, students: 0, session: 'N/A', total_fee_due: 0, total_fee_collected: 0 })
  const [studentAttendancePct, setStudentAttendancePct] = useState(null)

  const fetchLinkedParent = async () => {
    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/students/my-parent", {
        headers: getHeaders()
      })
      if (res.ok) {
        const data = await res.json()
        setLinkedParent(data)
        if (data) {
          setEditParentForm({ first_name: data.first_name, last_name: data.last_name, email: data.email, phone: data.phone || "" })
        }
      } else {
        setLinkedParent(null)
      }
    } catch (err) {
      console.error(err)
    }
  }

  const fetchStudentAttendance = async () => {
    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/students/my-attendance", {
        headers: getHeaders()
      })
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data) && data.length > 0) {
          const present = data.filter(a => a.status?.toLowerCase() === 'present').length;
          const pct = ((present / data.length) * 100).toFixed(1);
          setStudentAttendancePct(pct);
        } else {
          setStudentAttendancePct("0.0");
        }
      }
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    if (user.role === "student") {
      fetchLinkedParent()
      fetchStudentAttendance()
    } else if (user.role === "parent") {
      setLoading(true)
      fetch("https://school-erp-7xl9.onrender.com/parents/children", {
        headers: getHeaders()
      })
      .then(res => res.json())
      .then(data => {
        setChildren(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch(console.error)
    } else if (user.role === "admin" || user.role === "accountant") {
      fetch("https://school-erp-7xl9.onrender.com/admin/stats", {
        headers: getHeaders()
      })
      .then(res => res.json())
      .then(data => setAdminStats(data))
      .catch(console.error)
    }
  }, [user, selectedSessionId])

  const handleLinkParent = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/students/link-parent", {
        method: "POST",
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(parentForm)
      })
      if (res.ok) {
        alert("Parent account created and linked successfully!")
        setParentForm({ first_name: "", last_name: "", email: "", password: "" })
        fetchLinkedParent()
      } else {
        const error = await res.json()
        alert(error.detail || "Error linking parent")
      }
    } catch (err) {
      console.error(err)
    }
  }
  
  const handleEditParent = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/students/my-parent", {
        method: "PUT",
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(editParentForm)
      })
      if (res.ok) {
        alert("Parent updated successfully!")
        setIsEditingParent(false)
        fetchLinkedParent()
      } else {
        const error = await res.json()
        alert(error.detail || "Error updating parent")
      }
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Institutional School Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-5 sm:p-6 text-white shadow-md border border-amber-400/20">
        <div className="absolute right-0 top-0 h-full w-1/3 bg-amber-400/5 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src="/Savarkar vidyamandir_logo.png"
              alt="Savarkar Vidya Mandir"
              className="h-16 w-16 rounded-full object-cover border-2 border-amber-400/60 shadow-lg bg-white/10 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-heading">
                  Savarkar Vidya Mandir
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                  RTPS 3025/17
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Affiliated to CBSE & Bihar Board • Mahendru, Patna - 800006
              </p>
              <p className="text-[11px] text-amber-300/80 italic mt-0.5">
                "कृण्वन्तो विश्वमार्यम्" • Shaping Tomorrow's Leaders Today
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0 self-start md:self-auto">
            <div className="bg-white/10 backdrop-blur-xs px-3.5 py-2 rounded-xl border border-white/10 text-left md:text-right">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Active Portal</span>
              <span className="text-sm font-bold text-amber-300 capitalize">{user.role} Dashboard</span>
            </div>
          </div>
        </div>
      </div>

      <NoticeBoard />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Role Identity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-slate-900 capitalize">{user.role}</div>
            <p className="text-xs text-slate-500 mt-1">{user.email}</p>
          </CardContent>
        </Card>
        
        {(user.role === "admin" || user.role === "accountant") && (
          <>
            <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 text-blue-600" /> Active Classes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold text-slate-900">{adminStats.classes || 0}</div>
                <p className="text-xs text-slate-500 mt-1">In Session {adminStats.session}</p>
              </CardContent>
            </Card>
            <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-emerald-600" /> Enrolled Students
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold text-slate-900">{adminStats.students || 0}</div>
                <p className="text-xs text-slate-500 mt-1">Session {adminStats.session}</p>
              </CardContent>
            </Card>
            <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-1.5">
                  <IndianRupee className="h-4 w-4 text-indigo-600" /> Fee Collection
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xl font-semibold text-slate-900">₹{adminStats.total_fee_collected || 0}</div>
                <p className="text-xs text-slate-500 mt-1">Of ₹{adminStats.total_fee_due || 0} Due</p>
              </CardContent>
            </Card>
          </>
        )}

        {user.role === "student" && studentAttendancePct !== null && (
          <Card className="shadow-sm border-slate-200/60 bg-white/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Attendance Percentage</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold text-slate-900">{studentAttendancePct}%</div>
            </CardContent>
          </Card>
        )}
      </div>
      
      {user.role === "student" && (
        linkedParent ? (
          <Card className="shadow-sm border-slate-200/50 mt-4 max-w-xl">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg text-slate-800">Linked Parent</CardTitle>
                <CardDescription className="text-slate-500">Your parent's account information.</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => setIsEditingParent(!isEditingParent)}>
                {isEditingParent ? "Cancel" : "Edit"}
              </Button>
            </CardHeader>
            <CardContent>
              {isEditingParent ? (
                <form onSubmit={handleEditParent} className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">First Name</label>
                      <Input required value={editParentForm.first_name} onChange={e => setEditParentForm({...editParentForm, first_name: e.target.value})} placeholder="Jane" />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Last Name</label>
                      <Input required value={editParentForm.last_name} onChange={e => setEditParentForm({...editParentForm, last_name: e.target.value})} placeholder="Doe" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Email</label>
                      <Input required type="email" value={editParentForm.email} onChange={e => setEditParentForm({...editParentForm, email: e.target.value})} placeholder="parent@example.com" />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Phone</label>
                      <Input value={editParentForm.phone} onChange={e => setEditParentForm({...editParentForm, phone: e.target.value})} placeholder="123-456-7890" />
                    </div>
                  </div>
                  <Button type="submit" className="mt-2 bg-blue-600 hover:bg-blue-700 text-white">Save Changes</Button>
                </form>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="text-lg font-medium">{linkedParent.first_name} {linkedParent.last_name}</div>
                  <div className="text-sm text-slate-500">{linkedParent.email}</div>
                  {linkedParent.phone && <div className="text-sm text-slate-500">{linkedParent.phone}</div>}
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="shadow-sm border-slate-200/50 mt-4 max-w-xl">
            <CardHeader>
              <CardTitle className="text-lg text-slate-800">Link Parent Account</CardTitle>
              <CardDescription className="text-slate-500">Create and link a parent account to your profile.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLinkParent} className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">First Name</label>
                    <Input required value={parentForm.first_name} onChange={e => setParentForm({...parentForm, first_name: e.target.value})} placeholder="Jane" />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Last Name</label>
                    <Input required value={parentForm.last_name} onChange={e => setParentForm({...parentForm, last_name: e.target.value})} placeholder="Doe" />
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Email</label>
                  <Input required type="email" value={parentForm.email} onChange={e => setParentForm({...parentForm, email: e.target.value})} placeholder="parent@example.com" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Password</label>
                  <Input required type="password" value={parentForm.password} onChange={e => setParentForm({...parentForm, password: e.target.value})} placeholder="••••••••" />
                </div>
                <Button type="submit" className="mt-2 bg-blue-600 hover:bg-blue-700 text-white">Create & Link Parent</Button>
              </form>
            </CardContent>
          </Card>
        )
      )}

      {user.role === "parent" && (
        <Card className="shadow-sm border-slate-200/50 mt-4 max-w-xl">
          <CardHeader>
            <CardTitle className="text-lg text-slate-800">My Children Summary</CardTitle>
            <CardDescription className="text-slate-500">Students linked to your account.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-slate-500">Loading children...</div>
            ) : children.length === 0 ? (
              <div className="text-slate-500">No children linked to this account yet.</div>
            ) : (
              <div className="flex flex-col gap-2">
                {children.map(child => (
                  <div key={child.id} className="flex justify-between items-center p-3 border border-slate-100 rounded-md bg-slate-50">
                    <span className="font-medium text-slate-700">{child.first_name} {child.last_name}</span>
                    <span className="text-xs text-slate-500">{child.email}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default DashboardOverview
