import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from './ui/sheet';
import { Trash2, Plus, Edit, CheckCircle, AlertCircle } from 'lucide-react';
import { useSession } from '../context/SessionContext';

const FeesManager = () => {
  const { token } = useOutletContext();
  const { getHeaders, selectedSessionId } = useSession();
  const [classes, setClasses] = useState([]);
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form State
  const [editConfigId, setEditConfigId] = useState(null);
  const [classId, setClassId] = useState('');
  const [title, setTitle] = useState('');
  const [month, setMonth] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [feeHeads, setFeeHeads] = useState([{ head_name: '', amount: '' }]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [classesRes, configsRes] = await Promise.all([
        fetch('https://school-erp-7xl9.onrender.com/classes/', {
          headers: getHeaders()
        }),
        fetch('https://school-erp-7xl9.onrender.com/fees/class-config', {
          headers: getHeaders()
        })
      ]);

      if (classesRes.ok && configsRes.ok) {
        const classesData = await classesRes.json();
        const configsData = await configsRes.json();
        setClasses(classesData);
        setConfigs(configsData);
      } else {
        setError('Failed to fetch data from the server.');
      }
    } catch (err) {
      setError('An error occurred while loading data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token, selectedSessionId]);

  const handleAddHead = () => {
    setFeeHeads([...feeHeads, { head_name: '', amount: '' }]);
  };

  const handleRemoveHead = (index) => {
    const updated = feeHeads.filter((_, i) => i !== index);
    setFeeHeads(updated);
  };

  const handleHeadChange = (index, field, value) => {
    const updated = [...feeHeads];
    updated[index][field] = value;
    setFeeHeads(updated);
  };

  const resetForm = () => {
    setEditConfigId(null);
    setClassId('');
    setTitle('');
    setMonth('');
    setDueDate('');
    setFeeHeads([{ head_name: '', amount: '' }]);
    setError('');
  };

  const handleEdit = (config) => {
    setEditConfigId(config.id);
    setClassId(config.class_id.toString());
    setTitle(config.title);
    setMonth(config.month);
    setDueDate(config.due_date);
    setFeeHeads(config.items.length > 0 ? config.items.map(i => ({ head_name: i.head_name, amount: i.amount })) : [{ head_name: '', amount: '' }]);
    setIsSheetOpen(true);
  };

  const handleDelete = async (configId) => {
    if (!window.confirm("Are you sure you want to delete this fee configuration? All associated pending fees for students will be removed.")) return;
    
    try {
      const response = await fetch(`https://school-erp-7xl9.onrender.com/fees/class-config/${configId}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (response.ok) {
        setSuccess('Fee configuration deleted.');
        fetchData();
      } else {
        setError('Failed to delete configuration.');
      }
    } catch (err) {
      setError('Network error during deletion.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!classId || !title || !month || !dueDate) {
      setError('Please fill in all required fields.');
      return;
    }

    const validHeads = feeHeads.filter(h => h.head_name.trim() !== '' && h.amount !== '');
    if (validHeads.length === 0) {
      setError('Please add at least one valid fee head with an amount.');
      return;
    }

    const payload = {
      class_id: parseInt(classId),
      title,
      month,
      due_date: dueDate,
      items: validHeads.map(h => ({
        head_name: h.head_name.trim(),
        amount: parseInt(h.amount) || 0
      }))
    };

    try {
      const url = editConfigId 
        ? `https://school-erp-7xl9.onrender.com/fees/class-config/${editConfigId}`
        : 'https://school-erp-7xl9.onrender.com/fees/class-config';
      
      const response = await fetch(url, {
        method: editConfigId ? 'PUT' : 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setSuccess(editConfigId ? 'Fee configuration updated successfully!' : 'Class Fee Configuration allocated successfully!');
        setIsSheetOpen(false);
        resetForm();
        fetchData();
      } else {
        const errData = await response.json();
        setError(errData.detail || 'Failed to save fee configuration.');
      }
    } catch (err) {
      setError('Network error. Failed to save configuration.');
    }
  };

  return (
    <div className="flex flex-col gap-6 p-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Manage Fees</h1>
          <p className="text-slate-500">Configure and allocate fees for classes and view allocated profiles.</p>
        </div>
        <Button onClick={() => { resetForm(); setIsSheetOpen(true); }} className="gap-2 self-start md:self-auto bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Allocate Class Fee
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
          <CardTitle>Allocated Class Fee Configurations</CardTitle>
          <CardDescription>View and manage all currently active class-level fee allocations.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-slate-500 py-8 text-center animate-pulse">Loading configurations...</div>
          ) : configs.length === 0 ? (
            <div className="text-slate-500 py-8 text-center border-2 border-dashed border-slate-100 rounded-lg">
              No fee configurations allocated yet. Click "Allocate Class Fee" to get started.
            </div>
          ) : (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Allocation Title</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Month</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Total Fee</TableHead>
                    <TableHead>Fee Heads Breakdown</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {configs.map((config) => {
                    const classroom = classes.find(c => c.id === config.class_id);
                    const classLabel = classroom ? `${classroom.grade}-${classroom.section} (${classroom.name})` : `Class ID: ${config.class_id}`;
                    const totalAmount = config.items.reduce((sum, item) => sum + item.amount, 0);

                    return (
                      <TableRow key={config.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-semibold text-slate-800">{config.title}</TableCell>
                        <TableCell className="text-slate-600">{classLabel}</TableCell>
                        <TableCell className="text-slate-600 font-medium">
                          {config.month}
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {new Date(config.due_date).toLocaleDateString(undefined, {
                            year: 'numeric', month: 'short', day: 'numeric'
                          })}
                        </TableCell>
                        <TableCell className="font-bold text-slate-900">₹{totalAmount}</TableCell>
                        <TableCell className="max-w-xs text-xs text-slate-500">
                          <div className="flex flex-wrap gap-1.5">
                            {config.items.map((item, idx) => (
                              <Badge key={item.id || idx} variant="secondary" className="bg-slate-100 text-slate-600 hover:bg-slate-100">
                                {item.head_name}: ₹{item.amount}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(config)} className="text-slate-500 hover:text-blue-600">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(config.id)} className="text-slate-500 hover:text-red-600">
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
            <SheetTitle>{editConfigId ? 'Edit Class Fee' : 'Allocate Class Fee'}</SheetTitle>
            <SheetDescription>{editConfigId ? 'Update fee structure configuration.' : 'Create a new fee structure configuration for a specific class.'}</SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="space-y-6 pt-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Select Class *</label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                disabled={!!editConfigId}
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
              <label className="text-sm font-semibold text-slate-700">Allocation Title *</label>
              <Input
                type="text"
                placeholder="e.g. October 2026 Fees"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Month *</label>
                <Input
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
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
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">Fee Heads / Items *</label>
                <Button type="button" variant="outline" size="sm" onClick={handleAddHead} className="gap-1 text-xs">
                  <Plus className="h-3 w-3" /> Add Head
                </Button>
              </div>

              <div className="space-y-2">
                {feeHeads.map((head, index) => (
                  <div key={index} className="flex gap-2 items-center">
                    <Input
                      type="text"
                      placeholder="Head Name (e.g. Tuition Fee)"
                      value={head.head_name}
                      onChange={(e) => handleHeadChange(index, 'head_name', e.target.value)}
                      className="flex-1"
                      required
                    />
                    <Input
                      type="number"
                      placeholder="Amount"
                      value={head.amount}
                      onChange={(e) => handleHeadChange(index, 'amount', e.target.value)}
                      className="w-24"
                      min="1"
                      required
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveHead(index)}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      disabled={feeHeads.length <= 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setIsSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                {editConfigId ? 'Update Fee' : 'Allocate Fee'}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default FeesManager;
