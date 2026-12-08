import React, { useState, useEffect, useMemo } from "react"
import { useOutletContext } from "react-router-dom"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "./ui/table"
import { Badge } from "./ui/badge"
import { 
  Users, 
  GraduationCap, 
  Search, 
  Filter, 
  RotateCcw, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  ArrowLeft,
  ChevronLeft, 
  ChevronRight, 
  UserCheck, 
  UserX,
  UserMinus,
  Mail,
  ShieldCheck,
  Sparkles,
  Layers
} from "lucide-react"
import { useSession } from "../context/SessionContext"

const PromotionWizard = () => {
  const { token } = useOutletContext()
  const { getHeaders } = useSession()
  
  // Master data
  const [sessions, setSessions] = useState([])
  const [classes, setClasses] = useState([])
  
  // Step tracker (1: Setup, 2: Student Config, 3: Validate & Preview, 4: Result)
  const [currentStep, setCurrentStep] = useState(1)

  // Step 1 State
  const [sourceSessionId, setSourceSessionId] = useState("")
  const [targetSessionId, setTargetSessionId] = useState("")
  const [defaultTargetClassId, setDefaultTargetClassId] = useState("")

  // Students & Per-Student Configurations
  const [students, setStudents] = useState([])
  const [existingTargetEnrollments, setExistingTargetEnrollments] = useState({}) // { [student_profile_id]: enrollment }
  const [loadingStudents, setLoadingStudents] = useState(false)
  
  // Student Configurations Map:
  // { [student_profile_id]: { action: 'promote'|'repeat'|'transfer'|'discontinue', target_class_id: '', roll_number: '' } }
  const [studentConfigs, setStudentConfigs] = useState({})

  // Staging Filters (Search button triggered)
  const [filterSearch, setFilterSearch] = useState("")
  const [filterClass, setFilterClass] = useState("all")
  const [filterSection, setFilterSection] = useState("all")
  const [filterAction, setFilterAction] = useState("all")

  // Applied Filters
  const [appliedFilters, setAppliedFilters] = useState({
    search: "",
    class_name: "all",
    section: "all",
    action: "all"
  })

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // Execution Status
  const [submitStatus, setSubmitStatus] = useState(null) // 'loading' | 'success' | 'error'
  const [submitMessage, setSubmitMessage] = useState("")
  const [executionResult, setExecutionResult] = useState(null)

  // Fetch Sessions and Classes on mount
  useEffect(() => {
    fetch("https://school-erp-7xl9.onrender.com/sessions/", { headers: getHeaders() })
      .then(res => res.json())
      .then(data => {
        const sessList = Array.isArray(data) ? data : []
        setSessions(sessList)
        if (sessList.length >= 1) {
          const activeSess = sessList.find(s => s.is_active) || sessList[0]
          setSourceSessionId(prev => {
            return sessList.some(s => s.id.toString() === prev) ? prev : activeSess.id.toString()
          })
          
          setTargetSessionId(prev => {
            if (sessList.some(s => s.id.toString() === prev && s.id !== activeSess.id)) {
              return prev
            }
            const candidate = sessList.find(s => s.id !== activeSess.id)
            return candidate ? candidate.id.toString() : ""
          })
        }
      })
      .catch(console.error)

    fetch("https://school-erp-7xl9.onrender.com/classes/", { headers: getHeaders() })
      .then(res => res.json())
      .then(data => setClasses(Array.isArray(data) ? data : []))
      .catch(console.error)
  }, [token])

  // Fetch Source Session Students & Target Session Enrollments
  useEffect(() => {
    if (!sourceSessionId) {
      setStudents([])
      return
    }

    setLoadingStudents(true)

    const fetchSourceStudents = fetch(`https://school-erp-7xl9.onrender.com/sessions/${sourceSessionId}/students`, { headers: getHeaders() }).then(r => r.json())
    const fetchTargetStudents = targetSessionId 
      ? fetch(`https://school-erp-7xl9.onrender.com/sessions/${targetSessionId}/students`, { headers: getHeaders() }).then(r => r.json()).catch(() => [])
      : Promise.resolve([])

    Promise.all([fetchSourceStudents, fetchTargetStudents])
      .then(([sourceData, targetData]) => {
        const studentList = Array.isArray(sourceData) ? sourceData : []
        setStudents(studentList)

        // Map existing target enrollments for duplicate checking
        const targetMap = {}
        if (Array.isArray(targetData)) {
          targetData.forEach(e => {
            const pid = e.student_profile_id || e.id
            targetMap[pid] = e
          })
        }
        setExistingTargetEnrollments(targetMap)

        // Initialize per-student configs
        const configs = {}
        studentList.forEach(s => {
          const pid = s.student_profile_id || s.id
          configs[pid] = {
            action: "promote",
            target_class_id: defaultTargetClassId || "",
            roll_number: ""
          }
        })
        setStudentConfigs(configs)
        setLoadingStudents(false)
      })
      .catch(err => {
        console.error(err)
        setLoadingStudents(false)
      })
  }, [sourceSessionId, targetSessionId, token])

  // Unique sections & classes
  const uniqueSections = useMemo(() => {
    const setSec = new Set()
    classes.forEach(c => { if (c.section) setSec.add(c.section) })
    return Array.from(setSec).sort()
  }, [classes])

  const uniqueClasses = useMemo(() => {
    const setCls = new Set()
    students.forEach(s => { if (s.class_name) setCls.add(s.class_name) })
    return Array.from(setCls).sort()
  }, [students])

  // Apply Staging Filters on Search Button Click
  const handleApplyFilters = (e) => {
    if (e) e.preventDefault()
    setAppliedFilters({
      search: filterSearch.trim().toLowerCase(),
      class_name: filterClass,
      section: filterSection,
      action: filterAction
    })
    setCurrentPage(1)
  }

  // Reset Filters
  const handleResetFilters = () => {
    setFilterSearch("")
    setFilterClass("all")
    setFilterSection("all")
    setFilterAction("all")
    setAppliedFilters({
      search: "",
      class_name: "all",
      section: "all",
      action: "all"
    })
    setCurrentPage(1)
  }

  // Filtered Students List
  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      const pid = student.student_profile_id || student.id
      const config = studentConfigs[pid] || { action: 'promote' }

      if (appliedFilters.search) {
        const query = appliedFilters.search
        const nameMatch = (student.student_name || "").toLowerCase().includes(query)
        const emailMatch = (student.email || "").toLowerCase().includes(query)
        const regMatch = (student.registration_number || "").toLowerCase().includes(query)
        const rollMatch = (student.roll_number || "").toLowerCase().includes(query)
        if (!nameMatch && !emailMatch && !regMatch && !rollMatch) return false
      }

      if (appliedFilters.class_name !== "all" && student.class_name !== appliedFilters.class_name) return false
      if (appliedFilters.section !== "all" && student.section !== appliedFilters.section) return false
      if (appliedFilters.action !== "all" && config.action !== appliedFilters.action) return false

      return true
    })
  }, [students, studentConfigs, appliedFilters])

  // Paginated Students
  const totalPages = Math.ceil(filteredStudents.length / pageSize) || 1
  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredStudents.slice(start, start + pageSize)
  }, [filteredStudents, currentPage, pageSize])

  // Stat Counts
  const actionCounts = useMemo(() => {
    let promote = 0, repeat = 0, transfer = 0, discontinue = 0
    Object.values(studentConfigs).forEach(cfg => {
      if (cfg.action === 'promote') promote++
      else if (cfg.action === 'repeat') repeat++
      else if (cfg.action === 'transfer') transfer++
      else if (cfg.action === 'discontinue') discontinue++
    })
    return { promote, repeat, transfer, discontinue }
  }, [studentConfigs])

  // Target Class Distribution
  const targetClassDistribution = useMemo(() => {
    const dist = {}
    students.forEach(s => {
      const pid = s.student_profile_id || s.id
      const cfg = studentConfigs[pid]
      if (cfg && (cfg.action === 'promote' || cfg.action === 'repeat')) {
        const targetCid = cfg.target_class_id || defaultTargetClassId || s.class_id
        const targetClsObj = classes.find(c => c.id === parseInt(targetCid))
        const label = targetClsObj ? `${targetClsObj.grade}-${targetClsObj.section} (${targetClsObj.name})` : `Class ID ${targetCid}`
        dist[label] = (dist[label] || 0) + 1
      }
    })
    return dist
  }, [students, studentConfigs, defaultTargetClassId, classes])

  // Handle single student config update
  const handleUpdateStudentConfig = (pid, field, value) => {
    setStudentConfigs(prev => ({
      ...prev,
      [pid]: {
        ...prev[pid],
        [field]: value
      }
    }))
  }

  // Bulk actions on filtered students
  const handleBulkAction = (actionType) => {
    setStudentConfigs(prev => {
      const updated = { ...prev }
      filteredStudents.forEach(s => {
        const pid = s.student_profile_id || s.id
        updated[pid] = {
          ...updated[pid],
          action: actionType
        }
      })
      return updated
    })
  }

  const handleBulkTargetClass = (classId) => {
    setStudentConfigs(prev => {
      const updated = { ...prev }
      filteredStudents.forEach(s => {
        const pid = s.student_profile_id || s.id
        updated[pid] = {
          ...updated[pid],
          target_class_id: classId
        }
      })
      return updated
    })
  }

  // Execute Promotion API Call with Atomic DB Transaction
  const handleExecutePromotion = async () => {
    if (!sourceSessionId || !targetSessionId) {
      alert("Please select both source and target sessions.")
      return
    }

    if (sourceSessionId === targetSessionId) {
      alert("Source and Target sessions cannot be the same.")
      return
    }

    const payload = {
      source_session_id: parseInt(sourceSessionId),
      target_session_id: parseInt(targetSessionId),
      target_class_id: defaultTargetClassId ? parseInt(defaultTargetClassId) : null,
      actions: students.map(s => {
        const pid = s.student_profile_id || s.id
        const cfg = studentConfigs[pid] || { action: 'promote' }
        return {
          student_profile_id: parseInt(pid),
          action: cfg.action,
          target_class_id: cfg.target_class_id ? parseInt(cfg.target_class_id) : null,
          roll_number: cfg.roll_number.trim() || null
        }
      })
    }

    try {
      setSubmitStatus("loading")
      setSubmitMessage("Executing promotion via atomic database transaction...")
      
      const res = await fetch("https://school-erp-7xl9.onrender.com/sessions/promote", {
        method: "POST",
        headers: getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload)
      })

      if (res.ok) {
        const data = await res.json()
        setSubmitStatus("success")
        setExecutionResult(data)
        setSubmitMessage("Promotion transaction committed successfully!")
        setCurrentStep(4)
      } else {
        const errData = await res.json()
        setSubmitStatus("error")
        setSubmitMessage(errData.detail || "Error executing promotion transaction.")
      }
    } catch (err) {
      console.error(err)
      setSubmitStatus("error")
      setSubmitMessage("Network error during promotion execution.")
    }
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-16">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <GraduationCap className="h-8 w-8 text-blue-600" />
            Student Promotion Workflow Wizard
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Complete multi-step promotion with session-specific placement, duplicate prevention, and atomic DB transaction.
          </p>
        </div>
      </div>

      {/* Wizard Progress Indicator */}
      <div className="grid grid-cols-4 gap-2 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <div 
          onClick={() => setCurrentStep(1)}
          className={`flex items-center gap-2.5 p-2.5 rounded-lg cursor-pointer transition-all ${
            currentStep === 1 ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200' : currentStep > 1 ? 'text-slate-700 hover:bg-slate-50' : 'text-slate-400'
          }`}
        >
          <span className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${currentStep === 1 ? 'bg-blue-600 text-white' : currentStep > 1 ? 'bg-green-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
            1
          </span>
          <span className="text-xs">Setup Sessions</span>
        </div>

        <div 
          onClick={() => sourceSessionId && targetSessionId && setCurrentStep(2)}
          className={`flex items-center gap-2.5 p-2.5 rounded-lg cursor-pointer transition-all ${
            currentStep === 2 ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200' : currentStep > 2 ? 'text-slate-700 hover:bg-slate-50' : 'text-slate-400'
          }`}
        >
          <span className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${currentStep === 2 ? 'bg-blue-600 text-white' : currentStep > 2 ? 'bg-green-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
            2
          </span>
          <span className="text-xs">Configure Students</span>
        </div>

        <div 
          onClick={() => sourceSessionId && targetSessionId && students.length > 0 && setCurrentStep(3)}
          className={`flex items-center gap-2.5 p-2.5 rounded-lg cursor-pointer transition-all ${
            currentStep === 3 ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200' : currentStep > 3 ? 'text-slate-700 hover:bg-slate-50' : 'text-slate-400'
          }`}
        >
          <span className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${currentStep === 3 ? 'bg-blue-600 text-white' : currentStep > 3 ? 'bg-green-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
            3
          </span>
          <span className="text-xs">Validate & Preview</span>
        </div>

        <div 
          className={`flex items-center gap-2.5 p-2.5 rounded-lg transition-all ${
            currentStep === 4 ? 'bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200' : 'text-slate-400'
          }`}
        >
          <span className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${currentStep === 4 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
            4
          </span>
          <span className="text-xs">Execution Result</span>
        </div>
      </div>

      {/* STEP 1: SESSION & CLASS SETUP */}
      {currentStep === 1 && (
        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="border-b bg-slate-50/50 pb-4">
            <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2">
              <Layers className="h-5 w-5 text-blue-600" />
              Step 1: Academic Sessions & Class Scope
            </CardTitle>
            <CardDescription>Specify the source session, destination session, and default class advancement rules.</CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 p-4 border rounded-xl bg-slate-50/50">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">1. Source Session (From)</label>
                <select
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm bg-white font-medium text-slate-800 focus:ring-2 focus:ring-blue-500"
                  value={sourceSessionId}
                  onChange={e => setSourceSessionId(e.target.value)}
                >
                  <option value="" disabled>Select Source Session...</option>
                  {sessions.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.is_active ? "(Current Active Session)" : ""}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500">Students enrolled in this session will be evaluated for promotion.</p>
              </div>

              <div className="space-y-2 p-4 border rounded-xl bg-blue-50/30 border-blue-100">
                <label className="text-xs font-bold text-blue-800 uppercase tracking-wider flex items-center gap-1">
                  2. Destination Session (To) <ArrowRight className="h-3.5 w-3.5 text-blue-600" />
                </label>
                <select
                  className="w-full h-11 px-3 border border-blue-200 rounded-md text-sm bg-white font-medium text-slate-800 focus:ring-2 focus:ring-blue-500"
                  value={targetSessionId}
                  onChange={e => setTargetSessionId(e.target.value)}
                >
                  <option value="" disabled>Select Target Destination Session...</option>
                  {sessions.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.is_active ? "(Current Active Session)" : ""}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500">New enrollment records will be created in this target session.</p>
              </div>
            </div>

            <div className="space-y-2 p-4 border rounded-xl bg-slate-50/30">
              <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Default Target Class Allotment (Optional)</label>
              <select
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm bg-white text-slate-800 focus:ring-2 focus:ring-blue-500"
                value={defaultTargetClassId}
                onChange={e => setDefaultTargetClassId(e.target.value)}
              >
                <option value="">-- Automatic Class Grade Advancement (Default) --</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>
                    Assign to {c.grade}-{c.section} ({c.name})
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500">You can also override the target class individually for each student in Step 2.</p>
            </div>

            <div className="pt-4 border-t flex justify-end">
              <Button
                disabled={!sourceSessionId || !targetSessionId || sourceSessionId === targetSessionId}
                onClick={() => setCurrentStep(2)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium gap-2 px-6"
              >
                Next: Configure Students & Actions <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 2: STUDENT SELECTION, SEARCH & PER-STUDENT ACTIONS */}
      {currentStep === 2 && (
        <div className="space-y-6">
          {/* Summary Stat KPI Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Card className="shadow-sm border-slate-200 bg-white">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase">Enrolled Students</p>
                  <p className="text-2xl font-bold text-slate-900 mt-0.5">{students.length}</p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                  <Users className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-emerald-200 bg-emerald-50/40">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 uppercase">Promote Action</p>
                  <p className="text-2xl font-bold text-emerald-700 mt-0.5">{actionCounts.promote}</p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700">
                  <UserCheck className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-amber-200 bg-amber-50/40">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-amber-700 uppercase">Repeat Action</p>
                  <p className="text-2xl font-bold text-amber-700 mt-0.5">{actionCounts.repeat}</p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700">
                  <UserX className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-rose-200 bg-rose-50/40">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-rose-700 uppercase">Transfer / Discontinue</p>
                  <p className="text-2xl font-bold text-rose-700 mt-0.5">{actionCounts.transfer + actionCounts.discontinue}</p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-rose-100 flex items-center justify-center text-rose-700">
                  <UserMinus className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Advanced Search & Filter Bar (ON CLICK BUTTON TRIGGERED) */}
          <Card className="shadow-sm border-slate-200 bg-white">
            <CardHeader className="pb-3 border-b bg-slate-50/50">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
                    <Search className="h-4 w-4 text-blue-600" />
                    Advanced Search & Filters
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Filter students by class, section, status or text. Click <strong>"Search / Apply Filters"</strong> to execute.
                  </CardDescription>
                </div>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={handleResetFilters}
                  className="gap-1.5 text-xs text-slate-600 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={handleApplyFilters} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 items-end">
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-700">Search Query</label>
                  <div className="relative">
                    <Search className="h-4 w-4 absolute left-3 top-3 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="Search Name, Reg No, Roll No, or Email..."
                      value={filterSearch}
                      onChange={e => setFilterSearch(e.target.value)}
                      className="pl-9 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-slate-700">Filter by Class</label>
                  <select
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm bg-white text-slate-800"
                    value={filterClass}
                    onChange={e => setFilterClass(e.target.value)}
                  >
                    <option value="all">All Classes</option>
                    {uniqueClasses.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-slate-700">Filter by Section</label>
                  <select
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm bg-white text-slate-800"
                    value={filterSection}
                    onChange={e => setFilterSection(e.target.value)}
                  >
                    <option value="all">All Sections</option>
                    {uniqueSections.map(sec => (
                      <option key={sec} value={sec}>Section {sec}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-slate-700">Action Status</label>
                  <select
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm bg-white text-slate-800"
                    value={filterAction}
                    onChange={e => setFilterAction(e.target.value)}
                  >
                    <option value="all">All Actions</option>
                    <option value="promote">Promote</option>
                    <option value="repeat">Repeat</option>
                    <option value="transfer">Transfer</option>
                    <option value="discontinue">Discontinue</option>
                  </select>
                </div>

                <div className="sm:col-span-2 md:col-span-5 flex justify-end gap-2 pt-2 border-t mt-2">
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white gap-2 font-medium px-6">
                    <Search className="h-4 w-4" /> Search / Apply Filters
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Student Table & Bulk Controls */}
          <Card className="shadow-sm border-slate-200 bg-white overflow-hidden">
            <CardHeader className="bg-slate-50/60 border-b py-3 px-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg font-semibold text-slate-800">
                  Student Action & Destination Configuration
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Set action status, destination class/section, and roll numbers per student.
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500 font-medium mr-1">Bulk Actions ({filteredStudents.length} Visible):</span>
                <Button size="sm" variant="outline" onClick={() => handleBulkAction('promote')} className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 text-xs">
                  <UserCheck className="h-3.5 w-3.5 mr-1" /> Promote All
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleBulkAction('repeat')} className="bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 text-xs">
                  <UserX className="h-3.5 w-3.5 mr-1" /> Repeat All
                </Button>
                <select
                  className="h-8 px-2 border rounded-md text-xs bg-white text-slate-800"
                  onChange={e => e.target.value && handleBulkTargetClass(e.target.value)}
                  defaultValue=""
                >
                  <option value="" disabled>Set Bulk Target Class...</option>
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.grade}-{c.section} ({c.name})
                    </option>
                  ))}
                </select>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {loadingStudents ? (
                <div className="p-12 text-center text-slate-500 animate-pulse flex flex-col items-center gap-2">
                  <Users className="h-8 w-8 text-slate-400" />
                  <span>Loading student records...</span>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="p-12 text-center text-slate-500 border-2 border-dashed border-slate-100 m-6 rounded-xl">
                  No students match the search filter criteria.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-slate-100/70">
                      <TableRow>
                        <TableHead className="w-12 text-center">#</TableHead>
                        <TableHead className="min-w-[220px]">Student Identity</TableHead>
                        <TableHead>Email / Contact</TableHead>
                        <TableHead>Current Class</TableHead>
                        <TableHead>Action Status</TableHead>
                        <TableHead className="min-w-[200px]">Destination Class</TableHead>
                        <TableHead className="w-32">Destination Roll</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedStudents.map((student, idx) => {
                        const pid = student.student_profile_id || student.id
                        const cfg = studentConfigs[pid] || { action: 'promote', target_class_id: '', roll_number: '' }
                        const globalIdx = (currentPage - 1) * pageSize + idx + 1
                        const hasTargetEnrollment = !!existingTargetEnrollments[pid]

                        return (
                          <TableRow key={student.id} className="hover:bg-slate-50/80 transition-colors">
                            <TableCell className="text-center font-medium text-slate-400 text-xs">
                              {globalIdx}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs shrink-0">
                                  {student.student_name ? student.student_name.substring(0, 2).toUpperCase() : "ST"}
                                </div>
                                <div className="flex flex-col">
                                  <span className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                                    {student.student_name}
                                    {hasTargetEnrollment && (
                                      <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] py-0">
                                        Target Enrolled
                                      </Badge>
                                    )}
                                  </span>
                                  <span className="text-[11px] font-mono text-slate-500">Reg: {student.registration_number || 'N/A'}</span>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs text-slate-600">
                              <div className="flex items-center gap-1.5">
                                <Mail className="h-3.5 w-3.5 text-slate-400" />
                                {student.email || "N/A"}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col text-xs">
                                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 font-medium">
                                  {student.class_name || "Unassigned"}
                                </Badge>
                                <span className="text-[10px] text-slate-500 mt-0.5">Roll: {student.roll_number || '-'}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <select
                                className={`h-9 px-2 text-xs font-semibold rounded-md border focus:ring-2 focus:ring-blue-500 ${
                                  cfg.action === 'promote' ? 'bg-emerald-50 text-emerald-800 border-emerald-300' :
                                  cfg.action === 'repeat' ? 'bg-amber-50 text-amber-800 border-amber-300' :
                                  cfg.action === 'transfer' ? 'bg-purple-50 text-purple-800 border-purple-300' :
                                  'bg-rose-50 text-rose-800 border-rose-300'
                                }`}
                                value={cfg.action}
                                onChange={e => handleUpdateStudentConfig(pid, 'action', e.target.value)}
                              >
                                <option value="promote">Promote</option>
                                <option value="repeat">Repeat</option>
                                <option value="transfer">Transfer</option>
                                <option value="discontinue">Discontinue</option>
                              </select>
                            </TableCell>
                            <TableCell>
                              {cfg.action === 'transfer' || cfg.action === 'discontinue' ? (
                                <span className="text-xs text-slate-400 italic">No Target Class Required</span>
                              ) : (
                                <select
                                  className="w-full h-9 px-2 text-xs border border-slate-300 rounded-md bg-white text-slate-800 focus:ring-2 focus:ring-blue-500"
                                  value={cfg.target_class_id || defaultTargetClassId || student.class_id || ""}
                                  onChange={e => handleUpdateStudentConfig(pid, 'target_class_id', e.target.value)}
                                >
                                  <option value="">Same/Next Class Grade</option>
                                  {classes.map(c => (
                                    <option key={c.id} value={c.id}>
                                      {c.grade}-{c.section} ({c.name})
                                    </option>
                                  ))}
                                </select>
                              )}
                            </TableCell>
                            <TableCell>
                              {cfg.action === 'transfer' || cfg.action === 'discontinue' ? (
                                <span className="text-xs text-slate-400 font-mono">-</span>
                              ) : (
                                <Input
                                  type="text"
                                  placeholder="Auto"
                                  value={cfg.roll_number}
                                  onChange={e => handleUpdateStudentConfig(pid, 'roll_number', e.target.value)}
                                  className="h-9 text-xs font-mono text-center"
                                />
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* Pagination Controls */}
              {filteredStudents.length > 0 && (
                <div className="px-6 py-4 border-t bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
                  <div className="flex items-center gap-4">
                    <span>
                      Showing <strong>{(currentPage - 1) * pageSize + 1}</strong> to <strong>{Math.min(currentPage * pageSize, filteredStudents.length)}</strong> of <strong>{filteredStudents.length}</strong> students
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span>Per page:</span>
                      <select
                        className="h-8 px-2 border rounded-md bg-white text-xs text-slate-800"
                        value={pageSize}
                        onChange={e => { setPageSize(parseInt(e.target.value)); setCurrentPage(1); }}
                      >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      className="h-8 gap-1 text-xs"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" /> Previous
                    </Button>
                    
                    <span className="px-3 font-semibold text-slate-800">
                      Page {currentPage} of {totalPages}
                    </span>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      className="h-8 gap-1 text-xs"
                    >
                      Next <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-between items-center pt-2">
            <Button variant="outline" onClick={() => setCurrentStep(1)} className="gap-2">
              <ArrowLeft className="h-4 w-4" /> Back to Step 1
            </Button>
            <Button onClick={() => setCurrentStep(3)} className="bg-blue-600 hover:bg-blue-700 text-white gap-2 font-medium px-6">
              Next: Validate & Preview <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3: VALIDATION & PREVIEW */}
      {currentStep === 3 && (
        <div className="space-y-6">
          <Card className="shadow-sm border-slate-200 bg-white">
            <CardHeader className="border-b bg-slate-50/50 pb-4">
              <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-blue-600" />
                Step 3: Pre-Flight Validation & Promotion Preview
              </CardTitle>
              <CardDescription>Verify distribution, check duplicate enrollment warnings, and review final audit list.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              {/* Summary Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl border bg-emerald-50/50 border-emerald-200">
                  <p className="text-xs font-semibold text-emerald-800 uppercase">Promoted Students</p>
                  <p className="text-2xl font-bold text-emerald-700 mt-1">{actionCounts.promote}</p>
                </div>
                <div className="p-4 rounded-xl border bg-amber-50/50 border-amber-200">
                  <p className="text-xs font-semibold text-amber-800 uppercase">Repeated Students</p>
                  <p className="text-2xl font-bold text-amber-700 mt-1">{actionCounts.repeat}</p>
                </div>
                <div className="p-4 rounded-xl border bg-purple-50/50 border-purple-200">
                  <p className="text-xs font-semibold text-purple-800 uppercase">Transferred Students</p>
                  <p className="text-2xl font-bold text-purple-700 mt-1">{actionCounts.transfer}</p>
                </div>
                <div className="p-4 rounded-xl border bg-rose-50/50 border-rose-200">
                  <p className="text-xs font-semibold text-rose-800 uppercase">Discontinued Students</p>
                  <p className="text-2xl font-bold text-rose-700 mt-1">{actionCounts.discontinue}</p>
                </div>
              </div>

              {/* Target Class Distribution Breakdown */}
              <div className="p-4 border rounded-xl bg-slate-50/50 space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-4 w-4 text-blue-600" /> Target Class Allotment Distribution
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {Object.entries(targetClassDistribution).map(([clsLabel, count]) => (
                    <div key={clsLabel} className="flex justify-between items-center p-2.5 bg-white border rounded-lg shadow-2xs">
                      <span className="font-semibold text-slate-800">{clsLabel}</span>
                      <Badge variant="secondary" className="bg-blue-100 text-blue-700 font-bold">{count} students</Badge>
                    </div>
                  ))}
                </div>
              </div>

              {/* Final Confirmation Table */}
              <div className="border rounded-xl overflow-hidden">
                <Table>
                  <TableHeader className="bg-slate-100">
                    <TableRow>
                      <TableHead>Student Name</TableHead>
                      <TableHead>Registration No.</TableHead>
                      <TableHead>Source Class</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Destination Class</TableHead>
                      <TableHead>Destination Roll</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.slice(0, 15).map(student => {
                      const pid = student.student_profile_id || student.id
                      const cfg = studentConfigs[pid] || { action: 'promote' }
                      const targetCid = cfg.target_class_id || defaultTargetClassId || student.class_id
                      const targetClsObj = classes.find(c => c.id === parseInt(targetCid))
                      const targetLabel = targetClsObj ? `${targetClsObj.grade}-${targetClsObj.section}` : "Same Class"

                      return (
                        <TableRow key={student.id}>
                          <TableCell className="font-semibold text-slate-800">{student.student_name}</TableCell>
                          <TableCell className="font-mono text-xs text-slate-600">{student.registration_number || '-'}</TableCell>
                          <TableCell className="text-slate-600">{student.class_name}</TableCell>
                          <TableCell>
                            <Badge className={`capitalize ${
                              cfg.action === 'promote' ? 'bg-emerald-100 text-emerald-800 border-0' :
                              cfg.action === 'repeat' ? 'bg-amber-100 text-amber-800 border-0' :
                              'bg-rose-100 text-rose-800 border-0'
                            }`}>
                              {cfg.action}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium text-blue-700">
                            {cfg.action === 'transfer' || cfg.action === 'discontinue' ? '-' : targetLabel}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {cfg.action === 'transfer' || cfg.action === 'discontinue' ? '-' : cfg.roll_number || 'Auto-Assigned'}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                {students.length > 15 && (
                  <div className="p-3 text-center text-xs text-slate-500 bg-slate-50 border-t">
                    Showing first 15 of {students.length} students. All {students.length} will be committed in the transaction.
                  </div>
                )}
              </div>

              {submitMessage && (
                <div className={`p-4 rounded-xl border flex items-center justify-between ${
                  submitStatus === 'success' ? 'bg-green-50 border-green-200 text-green-800' :
                  submitStatus === 'error' ? 'bg-red-50 border-red-200 text-red-800' :
                  'bg-blue-50 border-blue-200 text-blue-800'
                }`}>
                  <div className="flex items-center gap-2">
                    {submitStatus === 'error' ? <AlertCircle className="h-5 w-5 text-red-600" /> : <CheckCircle2 className="h-5 w-5 text-green-600" />}
                    <span className="text-sm font-medium">{submitMessage}</span>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t flex justify-between items-center">
                <Button variant="outline" onClick={() => setCurrentStep(2)} className="gap-2">
                  <ArrowLeft className="h-4 w-4" /> Back to Step 2
                </Button>
                <Button
                  onClick={handleExecutePromotion}
                  disabled={submitStatus === "loading"}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2 px-8 shadow-md"
                >
                  {submitStatus === "loading" ? "Committing Transaction..." : "Confirm & Commit Promotion Transaction"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* STEP 4: RESULT AUDIT */}
      {currentStep === 4 && (
        <Card className="shadow-sm border-emerald-200 bg-white">
          <CardHeader className="border-b bg-emerald-50/60 pb-4">
            <CardTitle className="text-lg font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-emerald-600" />
              Promotion Transaction Completed Successfully!
            </CardTitle>
            <CardDescription className="text-emerald-700">
              All student enrollments and source statuses have been committed cleanly to the database.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            <div className="p-4 rounded-xl border bg-slate-50 space-y-2">
              <p className="text-sm font-semibold text-slate-800">Audit Summary:</p>
              <ul className="text-xs text-slate-600 space-y-1 list-disc pl-5">
                <li>Processed {executionResult?.count || students.length} student records.</li>
                <li>Source session enrollments marked as <strong>promoted</strong> / <strong>repeated</strong> / <strong>transferred</strong> / <strong>discontinued</strong> while preserving historical data.</li>
                <li>Target session enrollments created with status <strong>active</strong>.</li>
              </ul>
            </div>

            <div className="flex gap-4">
              <Button onClick={() => setCurrentStep(1)} className="bg-blue-600 hover:bg-blue-700 text-white">
                Start Another Promotion
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default PromotionWizard
