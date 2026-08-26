import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "./ui/sheet";
import { Trash2, Plus, Edit, BookOpen, AlertCircle, CheckCircle } from "lucide-react";

const AssignmentsManager = () => {
  const { token, role } = useOutletContext();
  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form State
  const [editId, setEditId] = useState(null);
  const [classId, setClassId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const classesRes = await fetch('http://localhost:8000/classes/', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // We will fetch assignments across all classes if admin, or we need to fetch them.
      // Wait, the backend only has `GET /assignments/?class_id=X` 
      // If we don't pass class_id, it returns []. Let's check backend/main.py.
      // Yes, `if class_id: return crud.get_assignments_by_class(db, class_id) return []`
      // So we have to fetch assignments for a specific class to view them.
      
      let classesData = [];
      if (classesRes.ok) {
        classesData = await classesRes.json();
        setClasses(classesData);
      }
      
      // To show all assignments, we might need to fetch for all classes, or we can just add a class filter dropdown to view assignments.
      // Let's fetch assignments for all classes by looping, since it's a small app.
      let allAssignments = [];
      for (const cls of classesData) {
        const assignRes = await fetch(`http://localhost:8000/assignments/?class_id=${cls.id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (assignRes.ok) {
          const assignData = await assignRes.json();
          // attach class info
          const withClassInfo = assignData.map(a => ({
            ...a,
            class_name: `${cls.grade}-${cls.section} (${cls.name})`
          }));
          allAssignments = [...allAssignments, ...withClassInfo];
        }
      }
      setAssignments(allAssignments);

    } catch (err) {
      setError('An error occurred while loading data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const resetForm = () => {
    setEditId(null);
    setClassId('');
    setTitle('');
    setDescription('');
    setDueDate('');
    setError('');
  };

  const handleEdit = (assignment) => {
    setEditId(assignment.id);
    setClassId(assignment.class_id.toString());
    setTitle(assignment.title);
    setDescription(assignment.description || '');
    setDueDate(assignment.due_date || '');
    setIsSheetOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this assignment?")) return;
    try {
      const response = await fetch(`http://localhost:8000/assignments/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setSuccess('Assignment deleted successfully.');
        fetchData();
      } else {
        setError('Failed to delete assignment.');
      }
    } catch (err) {
      setError('Network error during deletion.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!classId || !title || !dueDate || !description) {
      setError('Please fill in all required fields.');
      return;
    }

    const payload = {
      class_id: parseInt(classId),
      title: title.trim(),
      description: description.trim(),
      due_date: dueDate
    };

    try {
      const url = editId 
        ? `http://localhost:8000/assignments/${editId}`
        : 'http://localhost:8000/assignments/';
      
      const method = editId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setSuccess(editId ? 'Assignment updated successfully!' : 'Assignment created successfully!');
        setIsSheetOpen(false);
        resetForm();
        fetchData();
      } else {
        const errData = await response.json();
        setError(errData.detail || 'Failed to save assignment.');
      }
    } catch (err) {
      setError('Network error. Failed to save assignment.');
    }
  };

  const getStatus = (dueDate) => {
    if (!dueDate) return { label: 'No Due Date', color: 'bg-slate-100 text-slate-700' };
    const due = new Date(dueDate);
    const now = new Date();
    const diffTime = due - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { label: 'Overdue', color: 'bg-red-100 text-red-700' };
    if (diffDays <= 3) return { label: 'Due Soon', color: 'bg-amber-100 text-amber-700' };
    return { label: 'Active', color: 'bg-green-100 text-green-700' };
  };

  return (
    <div className="flex flex-col gap-6 p-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Manage Assignments</h1>
          <p className="text-slate-500">Create coursework and tasks for your classes.</p>
        </div>
        <Button onClick={() => { resetForm(); setIsSheetOpen(true); }} className="gap-2 self-start md:self-auto bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Create Assignment
        </Button>
      </div>

      {success && (
        <div className="flex items-center gap-2 p-4 text-sm bg-green-50 border border-green-200 text-green-700 rounded-lg">
          <CheckCircle className="h-5 w-5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-4 text-sm bg-red-50 border border-red-200 text-red-700 rounded-lg">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Card className="shadow-sm border-slate-200 bg-white">
        <CardHeader>
          <CardTitle>Posted Assignments</CardTitle>
          <CardDescription>View and manage assignments assigned to classes.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-slate-500 py-8 text-center animate-pulse">Loading assignments...</div>
          ) : assignments.length === 0 ? (
            <div className="text-slate-500 py-8 text-center border-2 border-dashed border-slate-100 rounded-lg">
              No assignments posted yet. Click "Create Assignment" to get started.
            </div>
          ) : (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Assignment Title</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Teacher</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignments.map((assignment) => {
                    const status = getStatus(assignment.due_date);
                    return (
                      <TableRow key={assignment.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-semibold text-slate-800">{assignment.title}</TableCell>
                        <TableCell className="text-slate-600">{assignment.class_name}</TableCell>
                        <TableCell className="text-slate-600">{assignment.teacher_name || 'You'}</TableCell>
                        <TableCell className="text-slate-600">
                          {assignment.due_date ? new Date(assignment.due_date).toLocaleDateString() : 'N/A'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`border-0 ${status.color}`}>
                            {status.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(assignment)} className="text-slate-500 hover:text-blue-600">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(assignment.id)} className="text-slate-500 hover:text-red-600">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto max-h-screen">
          <SheetHeader className="pb-4 border-b">
            <SheetTitle>{editId ? 'Edit Assignment' : 'Create Assignment'}</SheetTitle>
            <SheetDescription>{editId ? 'Update details of the assignment.' : 'Allot a new task to a class.'}</SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="space-y-6 pt-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Select Class *</label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                disabled={!!editId}
                className="w-full h-10 px-3 border border-slate-200 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                required
              >
                <option value="">-- Choose Class --</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.grade}-{c.section} ({c.name})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Heading / Title *</label>
              <Input
                type="text"
                placeholder="e.g. Chapter 5 Mathematics Exercises"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Due Date *</label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Task Details & Instructions *</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide task details, references, and what needs to be submitted..."
                className="w-full min-h-[150px] p-3 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                required
              />
            </div>

            <div className="pt-4 border-t flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setIsSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                {editId ? 'Update Assignment' : 'Post Assignment'}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default AssignmentsManager;
