import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Trash2, Calendar, Clock, BookOpen, AlertCircle } from "lucide-react";

const ExamTimetableManager = () => {
  const { token, user } = useOutletContext();
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form State
  const [title, setTitle] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [examDate, setExamDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  useEffect(() => {
    fetchClasses();
    fetchSubjects();
  }, [token]);

  useEffect(() => {
    if (selectedClass) {
      fetchExams(selectedClass);
    } else {
      setExams([]);
    }
  }, [selectedClass, token]);

  const fetchClasses = async () => {
    try {
      const res = await fetch("http://localhost:8000/classes/", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) setClasses(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSubjects = async () => {
    try {
      const res = await fetch("http://localhost:8000/subjects/", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) setSubjects(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchExams = async (classId) => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:8000/exams/timetable/${classId}`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        setExams(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!title || !selectedClass || !selectedSubject || !examDate || !startTime || !endTime) {
      setError("Please fill in all fields.");
      return;
    }

    const payload = {
      title,
      class_id: parseInt(selectedClass),
      subject_id: parseInt(selectedSubject),
      exam_date: examDate,
      start_time: startTime,
      end_time: endTime
    };

    try {
      const res = await fetch("http://localhost:8000/exams/timetable/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setTitle('');
        setExamDate('');
        setStartTime('');
        setEndTime('');
        fetchExams(selectedClass);
      } else {
        const data = await res.json();
        setError(data.detail || "Failed to create exam slot.");
      }
    } catch (err) {
      setError("Network error occurred.");
    }
  };

  const handleDelete = async (examId) => {
    if (!window.confirm("Are you sure you want to delete this exam slot?")) return;
    try {
      const res = await fetch(`http://localhost:8000/exams/timetable/${examId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        fetchExams(selectedClass);
      } else {
        alert("Failed to delete exam slot.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Filter subjects based on selected class if the subject is tied to a class, or show all if global
  const filteredSubjects = selectedClass ? subjects.filter(s => !s.class_id || s.class_id === parseInt(selectedClass)) : subjects;

  return (
    <div className="flex flex-col gap-6 p-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Manage Exam Timetable</h1>
        <p className="text-slate-500">Schedule examinations and manage slots for classes.</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 text-sm bg-red-50 text-red-700 border border-red-200 rounded-lg">
          <AlertCircle className="h-5 w-5 shrink-0" /> {error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {/* Creation Form */}
        <Card className="md:col-span-1 shadow-sm border-slate-200">
          <CardHeader className="bg-slate-50/50 border-b pb-4">
            <CardTitle className="text-lg">Schedule New Exam</CardTitle>
            <CardDescription>Add an exam slot to a class's timetable.</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Exam Title</label>
                <Input required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Mid-Term Mathematics" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Select Class</label>
                <select 
                  required
                  value={selectedClass} 
                  onChange={e => setSelectedClass(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-200 rounded-md text-sm bg-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- Choose Class --</option>
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.grade}-{c.section})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Subject</label>
                <select 
                  required
                  value={selectedSubject} 
                  onChange={e => setSelectedSubject(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-200 rounded-md text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  disabled={!selectedClass}
                >
                  <option value="">-- Choose Subject --</option>
                  {filteredSubjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Exam Date</label>
                <Input required type="date" value={examDate} onChange={e => setExamDate(e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Start Time</label>
                  <Input required type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">End Time</label>
                  <Input required type="time" value={endTime} onChange={e => setEndTime(e.target.value)} />
                </div>
              </div>

              <Button type="submit" className="mt-4 bg-blue-600 hover:bg-blue-700 text-white w-full">
                Schedule Exam
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Display Scheduled Exams */}
        <Card className="md:col-span-2 shadow-sm border-slate-200">
          <CardHeader className="bg-slate-50/50 border-b pb-4 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg">Scheduled Exams</CardTitle>
              <CardDescription>
                {selectedClass ? 'Showing exams for the selected class.' : 'Select a class to view its exam timetable.'}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {!selectedClass ? (
              <div className="p-8 text-center text-slate-500">
                Please select a class from the left panel to view exams.
              </div>
            ) : loading ? (
              <div className="p-8 text-center text-slate-500 animate-pulse">
                Loading exam timetable...
              </div>
            ) : exams.length === 0 ? (
              <div className="p-8 text-center text-slate-500 border-2 border-dashed border-slate-100 m-4 rounded-lg">
                No exams scheduled for this class yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {exams.map(exam => (
                    <TableRow key={exam.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-blue-500" />
                          {new Date(exam.exam_date).toLocaleDateString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-slate-600">
                          <Clock className="h-4 w-4 text-orange-500" />
                          {exam.start_time} - {exam.end_time}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-4 w-4 text-purple-500" />
                          {exam.subject_name}
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-600">{exam.title}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(exam.id)} className="text-slate-400 hover:text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ExamTimetableManager;
