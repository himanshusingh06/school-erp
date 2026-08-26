import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { Calendar, Clock, BookOpen, AlertCircle, FileText } from "lucide-react";

const ExamTimetableView = () => {
  const { token, user } = useOutletContext();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [studentProfile, setStudentProfile] = useState(null);

  useEffect(() => {
    fetchProfileAndExams();
  }, [token, user]);

  const fetchProfileAndExams = async () => {
    setLoading(true);
    try {
      if (user.role === "student") {
        const res = await fetch("http://localhost:8000/students/my-profile", {
          headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setStudentProfile(data);
          if (data.class_name) {
            // Need class_id. The endpoint above might not return class_id, let's fetch my-profile
            // Since we don't have class_id directly in the students/me response, let's do a workaround
            // Wait, we can fetch the classes and match by class_name, OR modify backend.
            // A better way is to use a dedicated endpoint if possible, but let's just fetch all classes and match.
            const classRes = await fetch("http://localhost:8000/classes/", {
              headers: { "Authorization": `Bearer ${token}` }
            });
            if (classRes.ok) {
              const classes = await classRes.json();
              const myClass = classes.find(c => `${c.grade}-${c.section}` === data.class_name);
              if (myClass) {
                fetchExams(myClass.id);
              } else {
                setError("Could not determine your class ID.");
                setLoading(false);
              }
            }
          } else {
            setError("You are not assigned to a class yet.");
            setLoading(false);
          }
        }
      } else if (user.role === "parent") {
        // For parents, fetch their children and then fetch exams for the first child (or allow selection)
        // Keeping it simple: fetch for the first child for now
        const res = await fetch("http://localhost:8000/parents/children", {
          headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
          const children = await res.json();
          if (children.length > 0 && children[0].class_name) {
            const classRes = await fetch("http://localhost:8000/classes/", {
              headers: { "Authorization": `Bearer ${token}` }
            });
            if (classRes.ok) {
              const classes = await classRes.json();
              const myClass = classes.find(c => `${c.grade}-${c.section}` === children[0].class_name);
              if (myClass) {
                fetchExams(myClass.id);
              } else {
                setError("Could not determine your child's class.");
                setLoading(false);
              }
            }
          } else {
            setError("No children found or they are not assigned to a class.");
            setLoading(false);
          }
        }
      } else {
        // Teacher or Admin who accidentally came here
        setError("This view is for students and parents.");
        setLoading(false);
      }
    } catch (err) {
      console.error(err);
      setError("An error occurred while loading exam data.");
      setLoading(false);
    }
  };

  const fetchExams = async (classId) => {
    try {
      const res = await fetch(`http://localhost:8000/exams/timetable/${classId}`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setExams(data);
      }
    } catch (err) {
      setError("Failed to fetch exams.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500 animate-pulse">Loading exam schedule...</div>;
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-2 p-4 text-sm bg-red-50 text-red-700 border border-red-200 rounded-lg">
          <AlertCircle className="h-5 w-5 shrink-0" /> {error}
        </div>
      </div>
    );
  }

  // Separate exams into upcoming and past based on today's date
  const today = new Date().toISOString().split('T')[0];
  const upcomingExams = exams.filter(e => e.exam_date >= today).sort((a, b) => a.exam_date.localeCompare(b.exam_date));
  const pastExams = exams.filter(e => e.exam_date < today);

  return (
    <div className="flex flex-col gap-6 p-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Exam Timetable</h1>
        <p className="text-slate-500">View your latest and upcoming examination schedule.</p>
      </div>

      {upcomingExams.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-orange-500" /> Upcoming Exams
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {upcomingExams.map(exam => (
              <Card key={exam.id} className="shadow-sm border-orange-200/50 relative overflow-hidden group">
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-orange-500"></div>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start gap-4 mb-1">
                    <CardTitle className="text-lg text-slate-800">{exam.title}</CardTitle>
                    <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                      Upcoming
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <BookOpen className="h-4 w-4 text-purple-500 shrink-0" />
                    <span className="font-medium text-slate-900">{exam.subject_name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Calendar className="h-4 w-4 text-blue-500 shrink-0" />
                    <span>{new Date(exam.exam_date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Clock className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>{exam.start_time} - {exam.end_time}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {pastExams.length > 0 && (
        <div className="space-y-4 mt-8">
          <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
            <FileText className="h-5 w-5 text-slate-400" /> Past Exams
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pastExams.map(exam => (
              <Card key={exam.id} className="shadow-sm border-slate-200 opacity-75 relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-slate-300"></div>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start gap-4 mb-1">
                    <CardTitle className="text-base text-slate-700">{exam.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <BookOpen className="h-4 w-4 shrink-0" />
                    <span>{exam.subject_name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Calendar className="h-4 w-4 shrink-0" />
                    <span>{new Date(exam.exam_date).toLocaleDateString()}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {exams.length === 0 && (
        <Card className="shadow-sm border-slate-200">
          <CardContent className="p-12 text-center text-slate-500 flex flex-col items-center gap-3">
            <BookOpen className="h-12 w-12 text-slate-300" />
            <p>No exams have been scheduled for your class yet.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ExamTimetableView;
