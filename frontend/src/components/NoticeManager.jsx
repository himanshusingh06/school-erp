import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "./ui/sheet";
import { Trash2, Plus, Edit, Megaphone, AlertCircle, CheckCircle } from "lucide-react";
import { useSession } from "../context/SessionContext";

const NoticeManager = () => {
  const { token } = useOutletContext();
  const { getHeaders, selectedSessionId } = useSession();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form State
  const [editId, setEditId] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetAudience, setTargetAudience] = useState('all');

  const fetchNotices = async () => {
    setLoading(true);
    try {
      const response = await fetch('https://school-erp-7xl9.onrender.com/notices/', {
        headers: getHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setNotices(data);
      } else {
        setError('Failed to fetch notices.');
      }
    } catch (err) {
      setError('An error occurred while loading notices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, [token, selectedSessionId]);

  const resetForm = () => {
    setEditId(null);
    setTitle('');
    setContent('');
    setTargetAudience('all');
    setError('');
  };

  const handleEdit = (notice) => {
    setEditId(notice.id);
    setTitle(notice.title);
    setContent(notice.content);
    setTargetAudience(notice.target_audience);
    setIsSheetOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this notice?")) return;
    try {
      const response = await fetch(`https://school-erp-7xl9.onrender.com/notices/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (response.ok) {
        setSuccess('Notice deleted successfully.');
        fetchNotices();
      } else {
        setError('Failed to delete notice.');
      }
    } catch (err) {
      setError('Network error during deletion.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!title || !content) {
      setError('Please fill in all required fields.');
      return;
    }

    const payload = {
      title: title.trim(),
      content: content.trim(),
      target_audience: targetAudience
    };

    try {
      const url = editId 
        ? `https://school-erp-7xl9.onrender.com/notices/${editId}`
        : 'https://school-erp-7xl9.onrender.com/notices/';
      
      const method = editId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setSuccess(editId ? 'Notice updated successfully!' : 'Notice created successfully!');
        setIsSheetOpen(false);
        resetForm();
        fetchNotices();
      } else {
        const errData = await response.json();
        setError(errData.detail || 'Failed to save notice.');
      }
    } catch (err) {
      setError('Network error. Failed to save notice.');
    }
  };

  const getTargetBadge = (target) => {
    switch (target) {
      case 'all': return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200 border-0">All Users</Badge>;
      case 'teacher': return <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-200 border-0">Teachers</Badge>;
      case 'student': return <Badge className="bg-green-100 text-green-800 hover:bg-green-200 border-0">Students</Badge>;
      case 'parent': return <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-200 border-0">Parents</Badge>;
      case 'accountant': return <Badge className="bg-cyan-100 text-cyan-800 hover:bg-cyan-200 border-0">Accountants</Badge>;
      default: return <Badge variant="outline">{target}</Badge>;
    }
  };

  return (
    <div className="flex flex-col gap-6 p-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Notice Board Manager</h1>
          <p className="text-slate-500">Create and manage system-wide announcements and notices.</p>
        </div>
        <Button onClick={() => { resetForm(); setIsSheetOpen(true); }} className="gap-2 self-start md:self-auto bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Create Notice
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
          <CardTitle className="flex items-center gap-2"><Megaphone className="h-5 w-5 text-blue-600"/> Published Notices</CardTitle>
          <CardDescription>View and manage all active and historical notices.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-slate-500 py-8 text-center animate-pulse">Loading notices...</div>
          ) : notices.length === 0 ? (
            <div className="text-slate-500 py-8 text-center border-2 border-dashed border-slate-100 rounded-lg">
              No notices published yet. Click "Create Notice" to broadcast an announcement.
            </div>
          ) : (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Target Audience</TableHead>
                    <TableHead>Published On</TableHead>
                    <TableHead>Author</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {notices.map((notice) => (
                    <TableRow key={notice.id} className="hover:bg-slate-50/50">
                      <TableCell className="font-semibold text-slate-800 max-w-[200px] truncate" title={notice.title}>
                        {notice.title}
                      </TableCell>
                      <TableCell>{getTargetBadge(notice.target_audience)}</TableCell>
                      <TableCell className="text-slate-600">
                        {notice.created_at ? new Date(notice.created_at).toLocaleDateString() : 'N/A'}
                      </TableCell>
                      <TableCell className="text-slate-600">{notice.author_name}</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(notice)} className="text-slate-500 hover:text-blue-600">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(notice.id)} className="text-slate-500 hover:text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto max-h-screen">
          <SheetHeader className="pb-4 border-b">
            <SheetTitle>{editId ? 'Edit Notice' : 'Create Notice'}</SheetTitle>
            <SheetDescription>{editId ? 'Update the details of the announcement.' : 'Broadcast a new announcement to users.'}</SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="space-y-6 pt-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Target Audience *</label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full h-10 px-3 border border-slate-200 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="all">All Users</option>
                <option value="teacher">Teachers</option>
                <option value="student">Students</option>
                <option value="parent">Parents</option>
                <option value="accountant">Accountants</option>
              </select>
              <p className="text-xs text-slate-500">Who should see this notice on their dashboard?</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Notice Title *</label>
              <Input
                type="text"
                placeholder="e.g. Upcoming Holiday, Fee Submission Deadline..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Notice Content *</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Provide the full details of the announcement..."
                className="w-full min-h-[200px] p-3 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                required
              />
            </div>

            <div className="pt-4 border-t flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setIsSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                {editId ? 'Update Notice' : 'Publish Notice'}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default NoticeManager;
