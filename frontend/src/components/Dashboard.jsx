import React, { useEffect, useState } from "react"
import { useNavigate, Outlet } from "react-router-dom"
import { SidebarProvider, SidebarTrigger, SidebarInset } from "./ui/sidebar"
import { AppSidebar } from "./AppSidebar"

const Dashboard = () => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) {
      navigate("/login")
      return
    }
    
    fetch("http://localhost:8000/users/me", {
      headers: { "Authorization": `Bearer ${token}` }
    })
    .then(res => {
      if (!res.ok) throw new Error("Unauthorized")
      return res.json()
    })
    .then(data => {
      setUser(data)
      setLoading(false)
    })
    .catch(() => {
      localStorage.removeItem("token")
      navigate("/login")
    })
  }, [navigate])

  const handleLogout = () => {
    localStorage.removeItem("token")
    navigate("/login")
  }

  if (!user || loading) return <div className="flex h-screen items-center justify-center bg-gray-50 text-gray-500 animate-pulse">Loading Workspace...</div>

  return (
    <SidebarProvider>
      <AppSidebar role={user.role} onLogout={handleLogout} />
      
      <SidebarInset className="bg-slate-50/50">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200/60 px-6 bg-white shadow-sm/50">
          <SidebarTrigger className="text-slate-500 hover:text-slate-900" />
          <div className="flex items-center gap-2 text-slate-800">
            <h1 className="text-lg font-medium">Welcome back, {user.first_name}</h1>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6 md:p-8">
          {/* We pass the user and token down to child routes via Outlet context */}
          <Outlet context={{ user, token: localStorage.getItem("token") }} />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

export default Dashboard
