import React, { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Button } from "./ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card"
import { Input } from "./ui/input"

const Profile = () => {
  const { user, token } = useOutletContext()
  
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    phone: "",
    address: "",
    date_of_birth: "",
    password: ""
  })
  const [status, setStatus] = useState({ type: "", message: "" })

  useEffect(() => {
    fetch("https://school-erp-7xl9.onrender.com/users/me", {
      headers: { "Authorization": `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setFormData(prev => ({
        ...prev,
        first_name: data.first_name || "",
        last_name: data.last_name || "",
        phone: data.phone || "",
        address: data.address || "",
        date_of_birth: data.date_of_birth ? data.date_of_birth.split('T')[0] : ""
      }))
    })
    .catch(console.error)
  }, [token])

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Only send non-empty fields to avoid overwriting with empty
    const payload = { ...formData }
    if (!payload.password) {
      delete payload.password
    }

    try {
      const res = await fetch("https://school-erp-7xl9.onrender.com/users/me/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(payload)
      })
      
      if (res.ok) {
        setStatus({ type: "success", message: "Profile updated successfully!" })
        setFormData(prev => ({ ...prev, password: "" })) // Clear password field
        setTimeout(() => setStatus({ type: "", message: "" }), 3000)
      } else {
        const error = await res.json()
        setStatus({ type: "error", message: error.detail || "Error updating profile" })
      }
    } catch (err) {
      console.error(err)
      setStatus({ type: "error", message: "An unexpected error occurred." })
    }
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">My Profile</h2>
        <p className="text-sm text-slate-500">Manage your personal information.</p>
      </div>

      <Card className="shadow-sm border-slate-200/60 max-w-2xl">
        <CardHeader>
          <CardTitle className="text-lg">Personal Details</CardTitle>
          <CardDescription>Update your contact and demographic information.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">First Name</label>
                <Input required value={formData.first_name} onChange={e => setFormData({...formData, first_name: e.target.value})} />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Last Name</label>
                <Input required value={formData.last_name} onChange={e => setFormData({...formData, last_name: e.target.value})} />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Email</label>
                <Input disabled value={user.email} className="bg-slate-50 text-slate-500" />
                <p className="text-xs text-slate-400">Email cannot be changed.</p>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Phone Number</label>
                <Input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="e.g. +1 234 567 8900" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Date of Birth</label>
                <Input type="date" value={formData.date_of_birth} onChange={e => setFormData({...formData, date_of_birth: e.target.value})} />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Address</label>
                <Input value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="Your full address" />
              </div>
            </div>

            <div className="flex flex-col gap-2 mt-2 pt-4 border-t">
              <label className="text-sm font-medium">New Password</label>
              <Input type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} placeholder="Leave blank to keep current password" />
            </div>

            <div className="flex items-center gap-4 mt-2">
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-8">Save Changes</Button>
              {status.message && (
                <span className={`text-sm font-medium ${status.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                  {status.message}
                </span>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default Profile
