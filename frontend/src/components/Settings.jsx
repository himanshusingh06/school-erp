import React from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { Button } from "./ui/button"

const Settings = () => {
  const { user } = useOutletContext()

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Settings</h2>
          <p className="text-sm text-slate-500">Manage your account settings and preferences.</p>
        </div>
      </div>

      <Card className="shadow-sm border-slate-200/60 max-w-2xl">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
          <CardTitle className="text-lg">Profile Information</CardTitle>
          <CardDescription>Update your personal details here.</CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex flex-col gap-4">
            <div className="flex justify-between border-b border-slate-100 pb-4">
              <span className="font-medium text-slate-600">Full Name</span>
              <span className="text-slate-900">{user.first_name} {user.last_name}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-4">
              <span className="font-medium text-slate-600">Email Address</span>
              <span className="text-slate-900">{user.email}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-4">
              <span className="font-medium text-slate-600">Account Role</span>
              <span className="text-slate-900 capitalize">{user.role}</span>
            </div>
            <div className="mt-4">
              <Button variant="outline" className="text-slate-700">Change Password</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default Settings
