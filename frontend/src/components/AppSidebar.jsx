import React from "react"
import { Link, useNavigate } from "react-router-dom"
import { Users, GraduationCap, Home, BookOpen, Settings, Calendar, ArrowUpCircle, UserCircle, UserPlus, Clock, History, CalendarDays, CheckCircle, IndianRupee, Megaphone, FileText, Globe } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
} from "./ui/sidebar"

export function AppSidebar({ role, onLogout }) {
  const navigate = useNavigate()

  const commonItems = [
    { title: "Profile", icon: UserCircle, href: "/dashboard/profile" },
    { title: "Settings", icon: Settings, href: "/dashboard/settings" },
  ];

  const navItems = {
    admin: [
      { title: "Dashboard", icon: Home, href: "/dashboard" },
      { title: "Manage Users", icon: Users, href: "/dashboard/users" },
      { title: "Manage Classes", icon: GraduationCap, href: "/dashboard/classes" },
      { title: "Subjects", icon: BookOpen, href: "/dashboard/subjects" },
      { title: "Sessions", icon: Calendar, href: "/dashboard/sessions" },
      { title: "Manage Fees", icon: IndianRupee, href: "/dashboard/fees" },
      { title: "Promote Students", icon: ArrowUpCircle, href: "/dashboard/promote" },
      { title: "Admissions", icon: UserPlus, href: "/dashboard/admissions" },
      { title: "Timetable", icon: CalendarDays, href: "/dashboard/timetable" },
      { title: "Notice Board", icon: Megaphone, href: "/dashboard/notices" },
      { title: "Website Studio", icon: Globe, href: "/dashboard/website" },
      { title: "Exams (Manage)", icon: FileText, href: "/dashboard/exams-manage" },
      { title: "History", icon: History, href: "/dashboard/history" },
      ...commonItems
    ],
    teacher: [
      { title: "My Dashboard", icon: Home, href: "/dashboard" },
      { title: "My Classes", icon: GraduationCap, href: "/dashboard/classes" },
      { title: "My Students", icon: Users, href: "/dashboard/students" },
      { title: "Take Attendance", icon: CheckCircle, href: "/dashboard/take-attendance" },
      { title: "Assignments", icon: BookOpen, href: "/dashboard/teacher-assignments" },
      { title: "Timetable", icon: CalendarDays, href: "/dashboard/timetable" },
      { title: "Notice Board", icon: Megaphone, href: "/dashboard/noticeboard" },
      { title: "Exams (Manage)", icon: FileText, href: "/dashboard/exams-manage" },
      ...commonItems
    ],
    student: [
      { title: "My Dashboard", icon: Home, href: "/dashboard" },
      { title: "My Classmates", icon: Users, href: "/dashboard/classmates" },
      { title: "My Assignments", icon: BookOpen, href: "/dashboard/assignments" },
      { title: "My Attendance", icon: CheckCircle, href: "/dashboard/my-attendance" },
      { title: "My Fees", icon: IndianRupee, href: "/dashboard/fees" },
      { title: "Timetable", icon: CalendarDays, href: "/dashboard/timetable" },
      { title: "Notice Board", icon: Megaphone, href: "/dashboard/noticeboard" },
      { title: "My Exams", icon: FileText, href: "/dashboard/exams-view" },
      ...commonItems
    ],
    parent: [
      { title: "My Dashboard", icon: Home, href: "/dashboard" },
      { title: "My Children", icon: Users, href: "/dashboard/children" },
      { title: "Notice Board", icon: Megaphone, href: "/dashboard/noticeboard" },
      { title: "My Exams", icon: FileText, href: "/dashboard/exams-view" },
      ...commonItems
    ],
    accountant: [
      { title: "Dashboard Overview", icon: Home, href: "/dashboard" },
      { title: "Collect Fees", icon: IndianRupee, href: "/dashboard/fees/collect" },
      { title: "Notice Board", icon: Megaphone, href: "/dashboard/noticeboard" },
      { title: "Profile", icon: UserCircle, href: "/dashboard/profile" }
    ],
  }

  const items = navItems[role] || navItems.student

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-3 px-3 py-4 border-b border-slate-100">
          <Link to="/" className="flex items-center gap-2.5 group min-w-0" title="Go to School Website">
            <img
              src="/Savarkar vidyamandir_logo.png"
              alt="Savarkar Vidya Mandir Crest"
              className="h-9 w-9 rounded-full object-cover border-2 border-amber-400/50 shadow-xs shrink-0 group-hover:scale-105 transition-transform"
            />
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold text-slate-900 leading-tight truncate group-hover:text-amber-700 transition-colors font-heading">
                Savarkar Vidya Mandir
              </span>
              <span className="text-[10px] font-semibold text-amber-600 uppercase tracking-wider">
                {role} Portal
              </span>
            </div>
          </Link>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Application</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <Link to={item.href} className="flex items-center gap-3">
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-3 border-t border-slate-100 flex flex-col gap-2">
        <Link
          to="/"
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-50 p-2 text-xs font-medium text-slate-600 hover:text-amber-700 hover:bg-amber-50/60 border border-slate-200/60 transition-colors"
        >
          <span>← School Website</span>
        </Link>
        <button
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-rose-50/80 p-2 text-xs font-semibold text-rose-600 hover:bg-rose-100 transition-colors"
        >
          Logout
        </button>
      </SidebarFooter>
    </Sidebar>
  )
}
