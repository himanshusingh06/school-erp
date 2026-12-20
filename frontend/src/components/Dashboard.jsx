import React, { useEffect, useState } from "react"
import { useNavigate, Outlet, Link } from "react-router-dom"
import { SidebarProvider, SidebarTrigger, SidebarInset } from "./ui/sidebar"
import { AppSidebar } from "./AppSidebar"
import { SessionProvider, useSession } from "../context/SessionContext"
import { Calendar, CheckCircle2, History, ExternalLink } from "lucide-react"

const DashboardHeader = ({ user }) => {
  const { sessions, selectedSessionId, selectedSession, activeSession, switchSession } = useSession()
  const isCanSwitch = user?.role === "admin" || user?.role === "accountant"

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 px-4 sm:px-6 bg-white/95 backdrop-blur shadow-xs z-10">
      <div className="flex items-center gap-3 min-w-0">
        <SidebarTrigger className="text-slate-500 hover:text-slate-900 shrink-0" />
        <Link to="/" className="flex items-center gap-2.5 min-w-0 group" title="Savarkar Vidya Mandir - Visit Public Website">
          <img
            src="/Savarkar vidyamandir_logo.png"
            alt="Savarkar Vidya Mandir Crest"
            className="h-8 w-8 rounded-full border border-amber-400/50 object-cover shadow-2xs shrink-0 group-hover:scale-105 transition-transform"
          />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900 leading-tight truncate group-hover:text-amber-700 transition-colors">
                Savarkar Vidya Mandir
              </span>
              <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200/60 uppercase">
                {user.role}
              </span>
            </div>
            <span className="text-xs text-slate-500 truncate">
              Welcome, {user.first_name} {user.last_name || ""}
            </span>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <Link
          to="/"
          className="hidden lg:flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-amber-700 hover:bg-amber-50/80 border border-slate-200 px-2.5 py-1.5 rounded-lg transition-colors"
          title="Visit Public Website"
        >
          <span>School Site</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
        {isCanSwitch ? (
          <div className="flex items-center gap-2.5 bg-slate-100/90 border border-slate-200 px-3 py-1.5 rounded-lg shadow-xs">
            <Calendar className="h-4 w-4 text-blue-600" />
            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Session:</span>
            <select
              value={selectedSessionId || ""}
              onChange={(e) => switchSession(e.target.value)}
              className="bg-transparent text-sm font-medium text-slate-800 focus:outline-none cursor-pointer pr-1"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.is_active ? "(Current Active)" : "(Historical)"}
                </option>
              ))}
            </select>
            {selectedSession?.is_active ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="h-3 w-3" /> Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                <History className="h-3 w-3" /> Historical
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg">
            <Calendar className="h-4 w-4 text-blue-600" />
            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Session:</span>
            <span className="text-sm font-semibold text-slate-800">
              {activeSession?.name || "Current Session"}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full ml-1">
              <CheckCircle2 className="h-3 w-3" /> Active
            </span>
          </div>
        )}
      </div>
    </header>
  )
}

const DashboardContent = ({ user, handleLogout }) => {
  const { selectedSessionId } = useSession()

  return (
    <SidebarProvider>
      <AppSidebar role={user.role} onLogout={handleLogout} />
      
      <SidebarInset className="bg-slate-50/50 flex flex-col h-screen overflow-hidden">
        <DashboardHeader user={user} />
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          {/* Outlet context passes user, token, and selectedSessionId so all child components can subscribe */}
          <Outlet context={{ user, token: localStorage.getItem("token"), selectedSessionId }} />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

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
    
    fetch("https://school-erp-7xl9.onrender.com/users/me", {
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
    localStorage.removeItem("selectedSessionId")
    navigate("/login")
  }

  if (!user || loading) return <div className="flex h-screen items-center justify-center bg-slate-50 text-slate-500 font-medium animate-pulse">Loading Workspace...</div>

  return (
    <SessionProvider user={user}>
      <DashboardContent user={user} handleLogout={handleLogout} />
    </SessionProvider>
  )
}

export default Dashboard
