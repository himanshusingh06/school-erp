import React from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { Card, CardContent } from "./ui/card"

const TimetableViewer = ({ slots }) => {
  if (!slots || slots.length === 0) {
    return (
      <Card className="shadow-sm border-slate-200/60">
        <CardContent className="p-8 text-center text-slate-500">
          No timetable data available.
        </CardContent>
      </Card>
    )
  }

  // Extract unique time slots (e.g. "08:00 - 09:00")
  const formatTime = (timeStr) => timeStr ? timeStr.substring(0, 5) : ""
  
  const uniqueTimes = Array.from(new Set(slots.map(s => `${formatTime(s.start_time)} - ${formatTime(s.end_time)}`)))
    .sort((a, b) => a.localeCompare(b))
    
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
  
  // Filter out days that have absolutely no classes to save horizontal space?
  // Let's keep standard Mon-Fri at least, plus Sat/Sun if they have slots.
  const hasWeekend = slots.some(s => s.day_of_week === "Saturday" || s.day_of_week === "Sunday")
  const visibleDays = hasWeekend ? days : days.slice(0, 5)

  return (
    <Card className="shadow-sm border-slate-200/60 overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="w-32 whitespace-nowrap border-r font-semibold">Time</TableHead>
              {visibleDays.map(day => (
                <TableHead key={day} className="min-w-[150px] text-center font-semibold">{day}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {uniqueTimes.map(time => (
              <TableRow key={time} className="hover:bg-slate-50/50">
                <TableCell className="font-medium whitespace-nowrap border-r text-slate-600 bg-slate-50/30">
                  {time}
                </TableCell>
                {visibleDays.map(day => {
                  const slot = slots.find(s => s.day_of_week === day && `${formatTime(s.start_time)} - ${formatTime(s.end_time)}` === time)
                  return (
                    <TableCell key={day} className="p-2 border-r last:border-r-0">
                      {slot ? (
                        <div className="flex flex-col p-2 bg-blue-50/50 rounded-md border border-blue-100/50 h-full justify-center">
                          <span className="font-semibold text-blue-800 text-sm leading-tight mb-1">
                            {slot.subject?.name}
                          </span>
                          <span className="text-xs text-slate-600">
                            {slot.teacher?.first_name} {slot.teacher?.last_name}
                          </span>
                        </div>
                      ) : (
                        <div className="h-full w-full flex items-center justify-center min-h-[60px]">
                          <span className="text-slate-300 text-xs">-</span>
                        </div>
                      )}
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Card>
  )
}

export default TimetableViewer
