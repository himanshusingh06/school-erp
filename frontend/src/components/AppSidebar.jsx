import React from "react"
import { Link, useNavigate } from "react-router-dom"
import { Users, GraduationCap, Home, BookOpen, Settings, Calendar, ArrowUpCircle, UserCircle, UserPlus, Clock, History, CalendarDays, CheckCircle, IndianRupee, Megaphone, FileText } from "lucide-react"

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
        <div className="flex items-center gap-2 px-2 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold leading-none tracking-tight">School ERP</span>
            <span className="text-xs font-medium text-gray-500 uppercase">{role}</span>
          </div>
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
      <SidebarFooter className="p-4 border-t">
        <button
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-gray-100 p-2 text-sm font-medium hover:bg-gray-200"
        >
          Logout
        </button>
      </SidebarFooter>
    </Sidebar>
  )
}
