
import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { User, ShiftApplication, ClockLog, Shift, LeaveRequest, ExpenseClaim } from '../types';
import { db } from '../services/db';

export const Admin: React.FC = () => {
  const [tab, setTab] = useState<'applications' | 'crew' | 'logs' | 'shifts' | 'timesheets' | 'hr'>('applications');
  const [crew, setCrew] = useState<User[]>([]);
  const [apps, setApps] = useState<ShiftApplication[]>([]);
  const [logs, setLogs] = useState<ClockLog[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [expenses, setExpenses] = useState<ExpenseClaim[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [syncing, setSyncing] = useState(false);
  
  // Payroll State
  const [expandedPayrollUser, setExpandedPayrollUser] = useState<string | null>(null);

  // Current logged in admin
  const currentUser = db.getCurrentUser();
  const isSuperUser = currentUser?.role === 'admin' && (
    currentUser.email === 'rickykennedy@gmail.com' || 
    currentUser.email === 'leroquoz@gmail.com' || 
    currentUser.email === 'davey@crewportal.co.uk'
  );

  // Form State for Adding/Editing Shifts
  const [isEditing, setIsEditing] = useState(false);
  const [currentShift, setCurrentShift] = useState<Partial<Shift>>({});

  useEffect(() => {
    // 1. Load initial local data immediately
    loadData();

    // 2. Refresh from cloud in background, then update state if changed
    db.refresh().then(() => {
       loadData();
    });
  }, []);

  const loadData = () => {
    setCrew(db.getUsers());
    setApps(db.getApplications());
    setLogs(db.getLogs());
    setLeaveRequests(db.getLeaveRequests());
    setExpenses(db.getExpenses());
    setShifts(db.getShifts());
  };

  const handleForceSync = async () => {
     setSyncing(true);
     const result = await db.syncLocalToCloud();
     setSyncing(false);
     if (result.success) {
         alert("Database successfully synced to cloud.");
     } else {
         alert("Sync failed. Check internet connection.");
     }
  };

  const handleAppStatus = (appId: string, status: ShiftApplication['status']) => {
    const registry = db.getApplications();
    const app = registry.find(a => a.id === appId);
    if (app) {
      app.status = status;
      db.saveApplication(app);
      setApps(db.getApplications());
    }
  };
  
  const handleLeaveStatus = (id: string, status: 'approved' | 'rejected') => {
    const req = leaveRequests.find(l => l.id === id);
    if (req) {
        const updated = { ...req, status };
        db.saveLeaveRequest(updated);
        setLeaveRequests(db.getLeaveRequests());
    }
  };

  const handleExpenseStatus = (id: string, status: 'approved' | 'paid') => {
    const exp = expenses.find(e => e.id === id);
    if (exp) {
        const updated = { ...exp, status };
        db.saveExpense(updated);
        setExpenses(db.getExpenses());
    }
  };

  const handleDeleteShift = (id: string) => {
    if (window.confirm("Are you sure you want to delete this shift? This cannot be undone.")) {
      db.deleteShift(id);
      setShifts(db.getShifts());
    }
  };

  const toggleUserRole = (targetUser: User) => {
    const newRole: 'crew' | 'admin' = targetUser.role === 'admin' ? 'crew' : 'admin';
    const confirmMsg = newRole === 'admin' 
      ? `Promote ${targetUser.name} to Admin? They will be able to post jobs and manage crew.`
      : `Demote ${targetUser.name} to Crew? They will lose access to the admin panel.`;
    
    if (window.confirm(confirmMsg)) {
       const updatedUser: User = { ...targetUser, role: newRole };
       db.saveUser(updatedUser);
       setCrew(db.getUsers());
       if (selectedUser?.id === targetUser.id) {
         setSelectedUser(updatedUser);
       }
    }
  };

  const handleSaveShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentShift.title || !currentShift.venue) return;

    // Defaults
    const shiftData = {
      ...currentShift,
      roles: currentShift.roles || [{ roleName: 'General Crew', qty: 1, filledBy: [] }],
      currency: 'GBP' as const,
      breakDuration: currentShift.breakDuration || 60,
      uniform: currentShift.uniform || 'Show Blacks',
      jobNumber: currentShift.jobNumber || `JOB-${Math.floor(Math.random() * 10000)}`
    };

    if (isEditing && currentShift.id) {
      // Edit existing
      db.saveShift(shiftData as Shift);
    } else {
      // Create new
      const newShift: Shift = {
        ...(shiftData as Shift),
        id: 's' + Math.random().toString(36).substr(2, 5),
        status: 'available',
        location: { lat: 0, lng: 0, address: currentShift.venue || '' },
        documents: currentShift.documents || []
      };
      db.saveShift(newShift);
    }

    setShifts(db.getShifts());
    setIsEditing(false);
    setCurrentShift({});
  };

  // Helper to add roles dynamically in the form
  const addRoleToShift = () => {
    const roles = currentShift.roles || [];
    setCurrentShift({ ...currentShift, roles: [...roles, { roleName: '', qty: 1, filledBy: [] }] });
  };

  const updateRole = (idx: number, field: string, value: any) => {
    const roles = [...(currentShift.roles || [])];
    roles[idx] = { ...roles[idx], [field]: value };
    setCurrentShift({ ...currentShift, roles });
  };
  
  // Payroll Helpers
  const handleMarkPaid = (appId: string, isPaid: boolean) => {
      const registry = db.getApplications();
      const app = registry.find(a => a.id === appId);
      if (app) {
          app.paymentStatus = isPaid ? 'paid' : 'unpaid';
          app.paidAt = isPaid ? new Date().toISOString() : undefined;
          db.saveApplication(app);
          setApps(db.getApplications());
      }
  };

  const handleMarkAllPaid = (userId: string) => {
      if(!window.confirm("Mark all completed shifts as PAID for this user?")) return;
      const registry = db.getApplications();
      let changed = false;
      registry.forEach(app => {
          if(app.userId === userId && app.status === 'accepted' && app.paymentStatus !== 'paid') {
              app.paymentStatus = 'paid';
              app.paidAt = new Date().toISOString();
              db.saveApplication(app);
              changed = true;
          }
      });
      if(changed) setApps(db.getApplications());
  };

  const calculateShiftPay = (app: ShiftApplication) => {
      const shift = shifts.find(s => s.id === app.shiftId);
      if (!shift) return { hours: 0, amount: 0, title: 'Unknown Shift', date: 'N/A', isEstimate: true, isLive: false };
      
      // 1. Calculate Scheduled (Backup)
      const start = new Date(shift.startTime).getTime();
      const end = new Date(shift.endTime).getTime();
      const breakHrs = (shift.breakDuration || 0) / 60;
      const scheduledHours = Math.max(0, ((end - start) / 36e5) - breakHrs);
      
      // 2. Calculate Actual (Primary)
      const appLogs = logs.filter(l => l.shiftId === shift.id && l.userId === app.userId)
                          .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

      let finalHours = scheduledHours;
      let isEstimate = true;
      let isLive = false;

      if (appLogs.length > 0) {
          let ms = 0;
          let clockInTime: number | null = null;
          
          appLogs.forEach(log => {
              if (log.type === 'in') {
                  clockInTime = new Date(log.timestamp).getTime();
              } else if (log.type === 'out' && clockInTime) {
                  ms += new Date(log.timestamp).getTime() - clockInTime;
                  clockInTime = null;
              }
          });

          // Check if currently clocked in
          if (clockInTime !== null) isLive = true;

          // If we have actual complete duration segments, use them
          // Note: We don't subtract break here if we rely on them clocking out for break.
          // If the duration is substantially different from 0, we use it.
          if (ms > 0) {
              finalHours = ms / (1000 * 60 * 60);
              isEstimate = false;
          }
      }

      return {
          hours: finalHours,
          amount: finalHours * shift.payRate,
          title: shift.title,
          date: shift.startTime,
          shiftId: shift.id,
          isEstimate,
          isLive
      };
  };

  const getCrewPayrollSummary = () => {
      const summary: Record<string, { user: User, totalDue: number, unpaidCount: number }> = {};
      
      crew.forEach(u => {
          summary[u.id] = { user: u, totalDue: 0, unpaidCount: 0 };
      });

      apps.forEach(app => {
          if (app.status === 'accepted' && app.paymentStatus !== 'paid' && summary[app.userId]) {
              const { amount } = calculateShiftPay(app);
              summary[app.userId].totalDue += amount;
              summary[app.userId].unpaidCount += 1;
          }
      });

      return Object.values(summary).filter(s => s.totalDue > 0 || s.unpaidCount > 0).sort((a,b) => b.totalDue - a.totalDue);
  };

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col lg:flex-row justify-between lg:items-end border-b border-zinc-800 pb-6 gap-4">
        <div>
          <h1 className="text-3xl font-black text-white italic tracking-tighter uppercase">Management HQ</h1>
          <p className="text-zinc-500 font-medium">Full System Oversight & Logistics</p>
        </div>
        <div className="flex gap-4">
           <button onClick={handleForceSync} disabled={syncing} className="bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-colors flex items-center gap-2">
              {syncing ? <span className="animate-spin">↻</span> : '☁'} {syncing ? 'Syncing...' : 'Push to Cloud'}
           </button>
           <div className="flex bg-zinc-900 rounded-lg p-1 border border-zinc-800 gap-1 overflow-x-auto">
             {['applications', 'crew', 'logs', 'shifts', 'timesheets', 'hr'].map((t) => (
               <button 
                  key={t}
                  onClick={() => setTab(t as any)} 
                  className={`px-4 py-2 rounded-md text-[10px] font-black uppercase transition-all whitespace-nowrap ${tab === t ? 'bg-yellow-500 text-black shadow-lg' : 'text-zinc-500 hover:text-white'}`}
                >
                  {t}
                </button>
             ))}
           </div>
        </div>
      </div>

      {tab === 'shifts' && (
        <div className="space-y-8 animate-in fade-in duration-300">
          <div className="flex justify-between items-center">
             <h2 className="text-xl font-black text-white uppercase italic tracking-tight">Production Schedule</h2>
             <Button variant="primary" onClick={() => { setIsEditing(false); setCurrentShift({ payRate: 15, breakDuration: 60, uniform: 'Show Blacks' }); }} className="text-[10px] font-black uppercase">Create New Shift</Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {shifts.map(shift => (
              <div key={shift.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 relative group">
                <div className="absolute top-4 right-4 flex gap-2">
                   <button onClick={() => { setIsEditing(true); setCurrentShift(shift); }} className="p-2 bg-zinc-800 rounded-lg hover:bg-zinc-700 text-zinc-400 hover:text-yellow-500 transition-colors">✎</button>
                   <button onClick={() => handleDeleteShift(shift.id)} className="p-2 bg-zinc-800 rounded-lg hover:bg-zinc-700 text-zinc-400 hover:text-red-500 transition-colors">✕</button>
                </div>
                <h3 className="text-lg font-black text-white uppercase italic tracking-tighter mb-1 pr-16">{shift.title}</h3>
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-4">#{shift.jobNumber} • 📍 {shift.venue}</p>
                <div className="space-y-1 mb-4">
                  <p className="text-xs text-zinc-400 font-bold uppercase tracking-widest">Rate: <span className="text-white">£{shift.payRate}/hr</span></p>
                  <p className="text-xs text-zinc-400 font-bold uppercase tracking-widest">Date: <span className="text-white">{new Date(shift.startTime).toLocaleDateString()}</span></p>
                </div>
                <div className="flex justify-between items-center pt-4 border-t border-zinc-800">
                   <span className="text-[9px] font-black text-zinc-600 uppercase">Applicants: {apps.filter(a => a.shiftId === shift.id).length}</span>
                   <span className="bg-green-500/10 text-green-500 text-[8px] font-black px-2 py-0.5 rounded uppercase">{shift.status}</span>
                </div>
              </div>
            ))}
            {shifts.length === 0 && (
                <div className="col-span-full py-12 text-center text-zinc-500 font-black uppercase italic opacity-50">
                    No active shifts found. Create one to begin.
                </div>
            )}
          </div>

          {(currentShift.payRate !== undefined || isEditing) && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6 overflow-y-auto">
               <form onSubmit={handleSaveShift} className="bg-zinc-900 border border-zinc-800 w-full max-w-2xl rounded-3xl p-8 space-y-4 shadow-2xl my-auto">
                  <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter mb-4">{isEditing ? 'Edit Production' : 'Register New Production'}</h3>
                  <div className="grid grid-cols-2 gap-4">
                     <div className="col-span-2 md:col-span-1">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Job Number</label>
                        <input required type="text" value={currentShift.jobNumber || ''} onChange={e => setCurrentShift({...currentShift, jobNumber: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none" placeholder="JOB-001" />
                     </div>
                     <div className="col-span-2 md:col-span-1">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Production Client</label>
                        <input required type="text" value={currentShift.client || ''} onChange={e => setCurrentShift({...currentShift, client: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none" placeholder="e.g. Live Nation" />
                     </div>
                     <div className="col-span-2">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Production Title</label>
                        <input required type="text" value={currentShift.title || ''} onChange={e => setCurrentShift({...currentShift, title: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none" placeholder="e.g. Glastonbury Setup" />
                     </div>
                     <div className="col-span-1">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Venue</label>
                        <input required type="text" value={currentShift.venue || ''} onChange={e => setCurrentShift({...currentShift, venue: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none" placeholder="Arena 1" />
                     </div>
                     <div className="col-span-1">
                         <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Job Type</label>
                         <select required value={currentShift.jobType || 'Corporate'} onChange={e => setCurrentShift({...currentShift, jobType: e.target.value as any})} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none">
                             <option value="Corporate">Corporate</option>
                             <option value="Music">Music</option>
                             <option value="Theatre">Theatre</option>
                             <option value="Broadcast">Broadcast</option>
                         </select>
                     </div>
                     
                     <div className="col-span-2 md:col-span-1">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Pay Rate (£/hr)</label>
                        <input required type="number" value={currentShift.payRate || 0} onChange={e => setCurrentShift({...currentShift, payRate: parseInt(e.target.value)})} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none" />
                     </div>
                     <div className="col-span-2 md:col-span-1">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Unpaid Break (Minutes)</label>
                        <input required type="number" value={currentShift.breakDuration || 0} onChange={e => setCurrentShift({...currentShift, breakDuration: parseInt(e.target.value)})} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none" />
                     </div>
                     <div className="col-span-2">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Uniform Requirement</label>
                        <input type="text" value={currentShift.uniform || ''} onChange={e => setCurrentShift({...currentShift, uniform: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none" placeholder="e.g. Steel Toes, Hard Hat, Black T-Shirt" />
                     </div>

                     <div className="col-span-2">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Date & Time</label>
                        <div className="flex gap-2">
                            <input required type="datetime-local" value={currentShift.startTime?.slice(0, 16) || ''} onChange={e => setCurrentShift({...currentShift, startTime: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none" />
                            <span className="self-center text-zinc-500">to</span>
                            <input required type="datetime-local" value={currentShift.endTime?.slice(0, 16) || ''} onChange={e => setCurrentShift({...currentShift, endTime: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none" />
                        </div>
                     </div>
                     <div className="col-span-2">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Brief Description</label>
                        <textarea value={currentShift.description || ''} onChange={e => setCurrentShift({...currentShift, description: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white h-24 focus:ring-1 focus:ring-yellow-500 outline-none resize-none" />
                     </div>
                     
                     {/* Roles Section */}
                     <div className="col-span-2 border-t border-zinc-800 pt-4">
                        <div className="flex justify-between items-center mb-2">
                            <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Required Crew Roles</label>
                            <button type="button" onClick={addRoleToShift} className="text-xs text-yellow-500 font-bold uppercase hover:underline">+ Add Role</button>
                        </div>
                        <div className="space-y-2">
                            {currentShift.roles?.map((role, idx) => (
                                <div key={idx} className="flex gap-2">
                                    <input type="text" placeholder="Role Name" value={role.roleName} onChange={(e) => updateRole(idx, 'roleName', e.target.value)} className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-white text-xs" />
                                    <input type="number" placeholder="Qty" value={role.qty} onChange={(e) => updateRole(idx, 'qty', parseInt(e.target.value))} className="w-20 bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-white text-xs" />
                                </div>
                            ))}
                        </div>
                     </div>

                  </div>
                  <div className="flex gap-4 pt-4">
                     <Button type="submit" fullWidth className="italic font-black uppercase">Save Shift</Button>
                     <Button variant="secondary" onClick={() => { setIsEditing(false); setCurrentShift({}); }} fullWidth className="italic font-black uppercase">Cancel</Button>
                  </div>
               </form>
            </div>
          )}
        </div>
      )}

      {/* TIMESHEETS TAB */}
      {tab === 'timesheets' && (
          <div className="space-y-6 animate-in fade-in duration-300">
             <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-zinc-800">
                    <h3 className="text-xl font-black text-white uppercase italic tracking-tight">Payroll & Timesheets</h3>
                    <p className="text-zinc-500 text-xs font-medium">Summary of all outstanding payments to crew.</p>
                </div>
                <div className="divide-y divide-zinc-800">
                    {getCrewPayrollSummary().map(({user, totalDue, unpaidCount}) => (
                        <div key={user.id} className="bg-zinc-900">
                           <div 
                              className="p-6 flex flex-col md:flex-row md:items-center justify-between cursor-pointer hover:bg-zinc-800/50 transition-colors"
                              onClick={() => setExpandedPayrollUser(expandedPayrollUser === user.id ? null : user.id)}
                           >
                              <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center font-black text-zinc-500">
                                      {user.name.charAt(0)}
                                  </div>
                                  <div>
                                      <h4 className="font-black text-white uppercase">{user.name}</h4>
                                      <p className="text-[10px] text-zinc-500 font-bold uppercase">{unpaidCount} Shifts Pending</p>
                                  </div>
                              </div>
                              <div className="flex items-center gap-6 mt-4 md:mt-0">
                                  <div className="text-right">
                                      <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Total Due</p>
                                      <p className="text-2xl font-black text-yellow-500 italic">£{totalDue.toFixed(2)}</p>
                                  </div>
                                  <div className="text-zinc-500 text-xl transform transition-transform duration-200" style={{ transform: expandedPayrollUser === user.id ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                                      ▼
                                  </div>
                              </div>
                           </div>
                           
                           {/* Expanded Details */}
                           {expandedPayrollUser === user.id && (
                               <div className="bg-zinc-950/50 border-t border-zinc-800 p-6 animate-in slide-in-from-top-2">
                                   <div className="flex justify-end mb-4">
                                       <Button variant="primary" onClick={() => handleMarkAllPaid(user.id)} className="text-[10px] uppercase font-black">Mark All as Paid</Button>
                                   </div>
                                   <table className="w-full text-left">
                                       <thead className="text-[10px] font-black text-zinc-500 uppercase tracking-widest border-b border-zinc-800">
                                           <tr>
                                               <th className="pb-3">Date</th>
                                               <th className="pb-3">Event</th>
                                               <th className="pb-3 text-right">Hours</th>
                                               <th className="pb-3 text-right">Amount</th>
                                               <th className="pb-3 text-center">Paid?</th>
                                           </tr>
                                       </thead>
                                       <tbody className="text-sm font-medium text-zinc-300">
                                           {apps.filter(a => a.userId === user.id && a.status === 'accepted').map(app => {
                                               const details = calculateShiftPay(app);
                                               return (
                                                   <tr key={app.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30">
                                                       <td className="py-3">{new Date(details.date).toLocaleDateString()}</td>
                                                       <td className="py-3">
                                                           <span className="font-bold text-white block">{details.title}</span>
                                                           {details.isLive && <span className="text-[9px] text-green-500 font-black uppercase animate-pulse">● Clocked In</span>}
                                                       </td>
                                                       <td className="py-3 text-right font-mono">
                                                          {details.hours.toFixed(1)} <span className="text-[9px] text-zinc-600">{details.isEstimate ? '(Sch)' : '(Act)'}</span>
                                                       </td>
                                                       <td className="py-3 text-right font-mono text-white">£{details.amount.toFixed(2)}</td>
                                                       <td className="py-3 text-center">
                                                           <input 
                                                              type="checkbox" 
                                                              checked={app.paymentStatus === 'paid'} 
                                                              onChange={(e) => handleMarkPaid(app.id, e.target.checked)}
                                                              className="w-5 h-5 accent-yellow-500 rounded bg-zinc-800 border-zinc-700 cursor-pointer"
                                                           />
                                                       </td>
                                                   </tr>
                                               );
                                           })}
                                       </tbody>
                                   </table>
                               </div>
                           )}
                        </div>
                    ))}
                    {getCrewPayrollSummary().length === 0 && (
                        <div className="p-12 text-center text-zinc-600 font-black uppercase italic">
                            No outstanding payments. All caught up!
                        </div>
                    )}
                </div>
             </div>
          </div>
      )}

      {tab === 'applications' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
            <table className="w-full text-left">
              <thead className="bg-zinc-800/50">
                <tr className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">
                  <th className="px-6 py-4 italic">Crew Name</th>
                  <th className="px-6 py-4 italic">Requested Show</th>
                  <th className="px-6 py-4 italic">Applied At</th>
                  <th className="px-6 py-4 italic">Current Status</th>
                  <th className="px-6 py-4 text-right italic">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {apps.map(app => {
                  const shift = shifts.find(s => s.id === app.shiftId);
                  return (
                    <tr key={app.id} className="hover:bg-zinc-800/20 group">
                      <td className="px-6 py-4 font-bold text-white uppercase tracking-tight">{app.userName}</td>
                      <td className="px-6 py-4">
                        <p className="text-zinc-300 text-sm font-black uppercase italic tracking-tighter">{shift?.title || 'Deleted Shift'}</p>
                        <p className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">@{shift?.venue || 'N/A'}</p>
                      </td>
                      <td className="px-6 py-4 text-zinc-500 text-[10px] font-bold uppercase">{new Date(app.appliedAt).toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest ${
                          app.status === 'accepted' ? 'bg-green-500/10 text-green-500' :
                          app.status === 'rejected' ? 'bg-red-500/10 text-red-500' : 'bg-zinc-800 text-zinc-500'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        {app.status === 'pending' && (
                          <div className="flex justify-end gap-2">
                            <button onClick={() => handleAppStatus(app.id, 'accepted')} className="text-[10px] font-black uppercase tracking-widest text-green-500 hover:bg-green-500/10 px-3 py-1.5 rounded-lg border border-green-500/20 transition-all">Approve</button>
                            <button onClick={() => handleAppStatus(app.id, 'rejected')} className="text-[10px] font-black uppercase tracking-widest text-red-500 hover:bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/20 transition-all">Decline</button>
                          </div>
                        )}
                        {app.status !== 'pending' && (
                          <button onClick={() => handleAppStatus(app.id, 'pending')} className="text-[8px] font-black uppercase tracking-widest text-zinc-600 hover:text-white">Reset Decision</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {apps.length === 0 && (
                  <tr><td colSpan={5} className="px-6 py-12 text-center text-zinc-600 italic uppercase font-bold text-xs tracking-widest">No Shift Requests Found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      
      {tab === 'hr' && (
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in duration-300">
           <div className="space-y-4">
              <h3 className="text-xl font-black text-white uppercase italic">Leave Requests</h3>
              {leaveRequests.map(req => {
                const user = crew.find(c => c.id === req.userId);
                return (
                  <div key={req.id} className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl relative overflow-hidden">
                     {req.status === 'pending' && <div className="absolute top-0 right-0 w-2 h-full bg-yellow-500"></div>}
                     <div className="flex justify-between items-start mb-2">
                        <div>
                           <p className="text-white font-black uppercase tracking-tighter">{user?.name || 'Unknown User'}</p>
                           <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{req.type}</p>
                        </div>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${req.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500' : 'bg-zinc-800 text-zinc-500'}`}>{req.status}</span>
                     </div>
                     <p className="text-zinc-400 text-xs mb-4">{new Date(req.startDate).toLocaleDateString()} - {new Date(req.endDate).toLocaleDateString()}</p>
                     {req.reason && <p className="text-zinc-500 text-xs italic bg-zinc-950 p-2 rounded mb-4">"{req.reason}"</p>}
                     
                     {req.status === 'pending' && (
                        <div className="flex gap-2">
                           <button onClick={() => handleLeaveStatus(req.id, 'approved')} className="flex-1 bg-green-500/10 hover:bg-green-500/20 text-green-500 py-2 rounded text-[10px] font-black uppercase transition-colors">Approve</button>
                           <button onClick={() => handleLeaveStatus(req.id, 'rejected')} className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-500 py-2 rounded text-[10px] font-black uppercase transition-colors">Reject</button>
                        </div>
                     )}
                  </div>
                );
              })}
              {leaveRequests.length === 0 && <p className="text-zinc-500 italic text-sm">No leave requests.</p>}
           </div>

           <div className="space-y-4">
              <h3 className="text-xl font-black text-white uppercase italic">Expense Claims</h3>
              {expenses.map(exp => {
                const user = crew.find(c => c.id === exp.userId);
                return (
                  <div key={exp.id} className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl relative overflow-hidden">
                     {exp.status === 'pending' && <div className="absolute top-0 right-0 w-2 h-full bg-yellow-500"></div>}
                     <div className="flex justify-between items-start mb-2">
                        <div>
                           <p className="text-white font-black uppercase tracking-tighter">{user?.name || 'Unknown User'}</p>
                           <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{exp.category}</p>
                        </div>
                        <p className="text-xl font-black text-white italic">£{exp.amount.toFixed(2)}</p>
                     </div>
                     <p className="text-zinc-400 text-xs mb-4">{exp.description}</p>
                     
                     {exp.status === 'pending' && (
                        <div className="flex gap-2">
                           <button onClick={() => handleExpenseStatus(exp.id, 'paid')} className="flex-1 bg-green-500/10 hover:bg-green-500/20 text-green-500 py-2 rounded text-[10px] font-black uppercase transition-colors">Mark Paid</button>
                           <button onClick={() => handleExpenseStatus(exp.id, 'approved')} className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white py-2 rounded text-[10px] font-black uppercase transition-colors">Approve</button>
                        </div>
                     )}
                     {exp.status !== 'pending' && <p className="text-green-500 text-xs font-black uppercase tracking-widest">Claim Processed: {exp.status}</p>}
                  </div>
                );
              })}
              {expenses.length === 0 && <p className="text-zinc-500 italic text-sm">No expense claims.</p>}
           </div>
         </div>
      )}

      {tab === 'crew' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in duration-300">
          <div className="lg:col-span-4 space-y-3">
             <h2 className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-4 italic">Active Database</h2>
             <div className="max-h-[600px] overflow-y-auto pr-2 space-y-2 custom-scrollbar">
               {crew.map(member => (
                 <button 
                   key={member.id} 
                   onClick={() => setSelectedUser(member)}
                   className={`w-full text-left p-4 rounded-xl border transition-all ${selectedUser?.id === member.id ? 'bg-yellow-500 border-yellow-500 scale-[1.02]' : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'}`}
                 >
                   <div className="flex justify-between items-center">
                      <div>
                         <p className={`font-black uppercase tracking-tight truncate ${selectedUser?.id === member.id ? 'text-black' : 'text-white'}`}>
                            {member.name} 
                            {member.role === 'admin' && <span className="text-[8px] bg-red-500 text-white px-1 ml-2 rounded">ADMIN</span>}
                         </p>
                         <p className={`text-[9px] font-bold ${selectedUser?.id === member.id ? 'text-black/60' : 'text-zinc-500'}`}>{member.email}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className={`text-[8px] font-black px-1.5 py-0.5 rounded border ${member.testPassed ? 'bg-green-500/10 border-green-500/30 text-green-600' : 'bg-red-500/10 border-red-500/30 text-red-600'}`}>
                          {member.testPassed ? 'OK' : 'FAIL'}
                        </span>
                      </div>
                   </div>
                 </button>
               ))}
             </div>
          </div>
          <div className="lg:col-span-8">
             {selectedUser ? (
               <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl h-full space-y-6">
                 <div className="flex justify-between items-start">
                    <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter leading-none">{selectedUser.name}</h2>
                    <div className="text-right">
                       <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block">Crew ID: {selectedUser.id}</span>
                       <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded mt-1 inline-block ${selectedUser.role === 'admin' ? 'bg-red-500 text-white' : 'bg-zinc-800 text-zinc-500'}`}>{selectedUser.role}</span>
                    </div>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-6">
                    <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                       <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-2">Payroll Status</p>
                       <p className="text-xs font-bold text-white uppercase tracking-tight italic">Verified: {selectedUser.bankDetails ? 'YES' : 'NO'}</p>
                    </div>
                    <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                       <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-2">Safety Record</p>
                       <p className="text-xs font-bold text-white uppercase tracking-tight italic">{selectedUser.testPassed ? 'LEVEL 1 COMPETENT' : 'AWAITING TRAINING'}</p>
                    </div>
                 </div>

                 <div className="bg-zinc-950 p-6 rounded-2xl border border-zinc-800">
                    <h4 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-4 italic">Personal File</h4>
                    <div className="space-y-4">
                       <div>
                          <p className="text-[8px] text-zinc-600 uppercase font-black">Address</p>
                          <p className="text-sm text-zinc-300 italic">{selectedUser.address?.street}, {selectedUser.address?.city} {selectedUser.address?.postcode}</p>
                       </div>
                       <div>
                          <p className="text-[8px] text-zinc-600 uppercase font-black">Bank Info</p>
                          <p className="text-xs font-mono text-zinc-400">Sort: {selectedUser.bankDetails?.sortCode} / Acc: {selectedUser.bankDetails?.accountNumber}</p>
                       </div>
                    </div>
                 </div>

                 {isSuperUser && selectedUser.email !== currentUser?.email && (
                    <div className="pt-6 border-t border-zinc-800">
                       <h4 className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-2">Super User Actions</h4>
                       <Button 
                          onClick={() => toggleUserRole(selectedUser)} 
                          variant={selectedUser.role === 'admin' ? 'secondary' : 'warning'}
                          className="text-[10px] font-black uppercase"
                       >
                          {selectedUser.role === 'admin' ? 'Demote to Crew' : 'Promote to Admin'}
                       </Button>
                    </div>
                 )}
               </div>
             ) : (
               <div className="h-full flex items-center justify-center bg-zinc-900/50 border border-zinc-800 border-dashed rounded-3xl p-12 text-center opacity-40">
                  <p className="text-zinc-500 font-black uppercase italic tracking-tighter text-xl">Select Member Dossier</p>
               </div>
             )}
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="animate-in slide-in-from-bottom duration-500">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
            <table className="w-full text-left">
              <thead className="bg-zinc-800/50">
                <tr className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">
                  <th className="px-6 py-4 italic">Crew</th>
                  <th className="px-6 py-4 italic">Action</th>
                  <th className="px-6 py-4 italic">GPS Coordinates</th>
                  <th className="px-6 py-4 text-right italic">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {logs.slice().reverse().map(log => {
                  const u = crew.find(c => c.id === log.userId);
                  return (
                    <tr key={log.id} className="hover:bg-zinc-800/20">
                      <td className="px-6 py-4">
                        <p className="text-white text-xs font-black uppercase tracking-tight italic">{u?.name || 'Unknown'}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-[9px] font-black px-2 py-1 rounded uppercase tracking-widest ${log.type === 'in' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                          {log.type}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <a 
                          href={`https://www.google.com/maps?q=${log.coords.latitude},${log.coords.longitude}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-[10px] font-mono text-yellow-500 hover:underline italic font-black"
                        >
                          {log.coords.latitude.toFixed(4)}, {log.coords.longitude.toFixed(4)} 📍
                        </a>
                      </td>
                      <td className="px-6 py-4 text-right text-zinc-500 text-[10px] font-bold uppercase">
                        {new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
