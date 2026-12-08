import React, { useState, useEffect } from "react"
import { useOutletContext, useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card"
import { Button } from "./ui/button"

const MyChildren = () => {
  const { token } = useOutletContext()
  const navigate = useNavigate()
  const [children, setChildren] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("https://school-erp-7xl9.onrender.com/parents/children-detail", {
      headers: { "Authorization": `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setChildren(Array.isArray(data) ? data : [])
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
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">My Children</h2>
        <p className="text-sm text-slate-500">Detailed overview of your linked children.</p>
      </div>

      {loading ? (
        <div className="text-slate-500">Loading children details...</div>
      ) : children.length === 0 ? (
        <Card className="shadow-sm border-slate-200/60 bg-white p-8 text-center">
          <div className="text-slate-500">No children linked to your account yet.</div>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {children.map(child => (
            <Card key={child.id} className="shadow-sm border-slate-200/60 flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg text-slate-800">{child.first_name} {child.last_name}</CardTitle>
                <CardDescription className="text-slate-500">{child.email}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">Registration No:</span>
                    <span className="text-sm font-medium">{child.registration_number || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">Class:</span>
                    <span className="text-sm font-medium">{child.class_name || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">Roll Number:</span>
                    <span className="text-sm font-medium">{child.roll_number || 'N/A'}</span>
                  </div>
                </div>
                <div className="mt-auto pt-4">
                  <Button 
                    className="w-full" 
                    variant="outline"
                    onClick={() => navigate(`/dashboard/children/${child.id}`)}
                  >
                    View Details
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

export default MyChildren
