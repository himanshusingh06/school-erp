import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { UserPlus, AlertCircle, CheckCircle2 } from "lucide-react"

const Admissions = () => {
  const { user, token } = useOutletContext()
  const [classes, setClasses] = useState([])
  const [loadingClasses, setLoadingClasses] = useState(true)
  
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    grade: "",
    parent_email: ""
  })
  
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (user.role !== "admin") return
    const fetchClasses = async () => {
      try {
        const res = await fetch("https://school-erp-7xl9.onrender.com/classes/", {
          headers: { "Authorization": `Bearer ${token}` }
        })
        if (res.ok) {
          setClasses(await res.json())
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoadingClasses(false)
      }
    }
    fetchClasses()
  }, [user, token])

  const uniqueGrades = Array.from(new Set(classes.map(c => c.grade))).sort((a, b) => 
    a.localeCompare(b, undefined, { numeric: true })
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(false)
    
    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/admissions/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email,
          password: formData.password,
          grade: formData.grade,
          parent_email: formData.parent_email || null
        })
      })
      
      if (res.ok) {
        setSuccess(true)
        setFormData({
          first_name: "",
          last_name: "",
          email: "",
          password: "",
          grade: "",
          parent_email: ""
        })
      } else {
        const data = await res.json()
        setError(data.detail || "Failed to admit student")
      }
    } catch (err) {
      setError("An unexpected error occurred.")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (user.role !== "admin") return <div>Access Denied</div>

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-3xl">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Admissions</h2>
        <p className="text-sm text-slate-500">Admit a new student to the school.</p>
      </div>

      <Card className="shadow-sm border-slate-200/60">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-blue-600" />
            <CardTitle className="text-lg">New Student Form</CardTitle>
          </div>
          <CardDescription>Fill out the details below to register and admit a new student.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {error && (
            <div className="mb-6 p-4 rounded-md bg-red-50 flex items-start gap-3 border border-red-100">
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
              <div className="text-sm text-red-800">{error}</div>
            </div>
          )}
          {success && (
            <div className="mb-6 p-4 rounded-md bg-green-50 flex items-start gap-3 border border-green-100">
              <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
              <div className="text-sm text-green-800">Student admitted successfully!</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">First Name</label>
                <Input required value={formData.first_name} onChange={e => setFormData({...formData, first_name: e.target.value})} placeholder="e.g. John" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Last Name</label>
                <Input required value={formData.last_name} onChange={e => setFormData({...formData, last_name: e.target.value})} placeholder="e.g. Doe" />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Email</label>
                <Input required type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="student@example.com" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Password</label>
                <Input required type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} placeholder="********" />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Grade</label>
                <select 
                  required 
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={formData.grade} 
                  onChange={e => setFormData({...formData, grade: e.target.value})}
                >
                  <option value="" disabled>Select Grade...</option>
                  {uniqueGrades.map(grade => (
                    <option key={grade} value={grade}>Grade {grade}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Parent Email (Optional)</label>
                <Input type="email" value={formData.parent_email} onChange={e => setFormData({...formData, parent_email: e.target.value})} placeholder="parent@example.com" />
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <Button type="submit" className="bg-blue-600 text-white hover:bg-blue-700" disabled={loading || loadingClasses}>
                {loading ? "Admitting..." : "Admit Student"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default Admissions
