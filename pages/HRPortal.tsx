
import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { User, LeaveRequest, ExpenseClaim, Skill, Shift, ClockLog, ShiftApplication } from '../types';
import { db } from '../services/db';
import { STANDARD_QUALIFICATIONS } from '../constants';

export const HRPortal: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'profile' | 'timesheets' | 'leave' | 'expenses' | 'skills'>('profile');
  const [user, setUser] = useState<User | null>(db.getCurrentUser());
  
  // Data State
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [expenses, setExpenses] = useState<ExpenseClaim[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [logs, setLogs] = useState<ClockLog[]>([]);
  const [applications, setApplications] = useState<ShiftApplication[]>([]);
  
  // Form Inputs
  const [leaveForm, setLeaveForm] = useState({ type: 'holiday', start: '', end: '', reason: '' });
  const [expenseForm, setExpenseForm] = useState({ category: 'travel', amount: '', desc: '' });
  
  // Skills Modal State
  const [isAddingSkill, setIsAddingSkill] = useState(false);
  const [skillForm, setSkillForm] = useState({ name: '', expiryDate: '', customName: '' });

  useEffect(() => {
    if (!user) return;
    const loadData = () => {
        setLeaveRequests(db.getLeaveRequests().filter(l => l.userId === user.id));
        setExpenses(db.getExpenses().filter(e => e.userId === user.id));
        setSkills(user.skills || []);
        setShifts(db.getShifts());
        setLogs(db.getLogs().filter(l => l.userId === user.id));
        setApplications(db.getApplications().filter(a => a.userId === user.id));
    };

    loadData();
    db.refresh().then(loadData);
  }, [user]);

  if (!user) return null;

  // --- Handlers ---

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveForm.start || !leaveForm.end) return;

    const newRequest: LeaveRequest = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.id,
      startDate: leaveForm.start,
      endDate: leaveForm.end,
      type: leaveForm.type as any,
      status: 'pending',
      reason: leaveForm.reason
    };

    db.saveLeaveRequest(newRequest);
    setLeaveRequests(prev => [...prev, newRequest]);
    setLeaveForm({ type: 'holiday', start: '', end: '', reason: '' });
  };

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseForm.amount || !expenseForm.desc) return;

    const newClaim: ExpenseClaim = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.id,
      amount: parseFloat(expenseForm.amount),
      category: expenseForm.category as any,
      description: expenseForm.desc,
      status: 'pending',
      date: new Date().toISOString()
    };

    db.saveExpense(newClaim);
    setExpenses(prev => [...prev, newClaim]);
    setExpenseForm({ category: 'travel', amount: '', desc: '' });
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = skillForm.name === 'Other' ? skillForm.customName : skillForm.name;
    if (!finalName) return;

    const newSkill: Skill = {
        id: Math.random().toString(36).substr(2, 9),
        name: finalName,
        expiryDate: skillForm.expiryDate,
        verified: false
    };

    const updatedUser = { ...user, skills: [...(user.skills || []), newSkill] };
    db.saveUser(updatedUser);
    setUser(updatedUser);
    setSkills(updatedUser.skills || []);
    setIsAddingSkill(false);
    setSkillForm({ name: '', expiryDate: '', customName: '' });
  };

  // --- Timesheet Calculation Helper ---
  const calculateShiftHours = (shiftId: string, shiftStart: string, shiftEnd: string, breakMins: number) => {
      // Scheduled
      const start = new Date(shiftStart).getTime();
      const end = new Date(shiftEnd).getTime();
      const scheduledDuration = (end - start) / (1000 * 60 * 60);
      const scheduledNet = Math.max(0, scheduledDuration - (breakMins / 60));

      // Actual
      const shiftLogs = logs.filter(l => l.shiftId === shiftId).sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      
      let actualMs = 0;
      let clockInTime: number | null = null;
      let firstClockIn: string | null = null;
      let lastClockOut: string | null = null;

      shiftLogs.forEach(log => {
          if (log.type === 'in') {
              clockInTime = new Date(log.timestamp).getTime();
              if (!firstClockIn) firstClockIn = log.timestamp;
          } else if (log.type === 'out' && clockInTime) {
              actualMs += new Date(log.timestamp).getTime() - clockInTime;
              clockInTime = null;
              lastClockOut = log.timestamp;
          }
      });
      
      // If currently clocked in, count until now
      if (clockInTime) {
          actualMs += new Date().getTime() - clockInTime;
      }

      const actualHours = actualMs / (1000 * 60 * 60);

      return {
          scheduledNet,
          actualHours,
          firstClockIn,
          lastClockOut,
          isLive: !!clockInTime
      };
  };

  return (
    <div className="pb-20">
      <div className="mb-8 border-b border-zinc-800 pb-6 flex flex-col md:flex-row justify-between items-end gap-4">
        <div>
           <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">My HR Portal</h1>
           <p className="text-zinc-500 font-medium">Manage your career, finances, and timesheets.</p>
        </div>
        <div className="flex bg-zinc-900 p-1 rounded-lg border border-zinc-800 overflow-x-auto">
           {['profile', 'timesheets', 'skills', 'leave', 'expenses'].map(tab => (
             <button
               key={tab}
               onClick={() => setActiveTab(tab as any)}
               className={`px-4 py-2 rounded text-[10px] font-black uppercase tracking-widest transition-colors ${activeTab === tab ? 'bg-yellow-500 text-black' : 'text-zinc-500 hover:text-white'}`}
             >
               {tab}
             </button>
           ))}
        </div>
      </div>

      <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
        
        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
                <div className="flex items-center gap-6 mb-8">
                   <div className="w-20 h-20 bg-zinc-800 rounded-2xl flex items-center justify-center text-3xl border-2 border-yellow-500 overflow-hidden">
                      <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.name}`} alt="avatar" />
                   </div>
                   <div>
                      <h2 className="text-2xl font-black text-white uppercase italic">{user.name}</h2>
                      <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">{user.role} • ID: {user.id.substring(0,6)}</p>
                   </div>
                </div>
                <div className="space-y-4">
                   <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                      <p className="text-[9px] text-zinc-500 font-black uppercase mb-1">Email</p>
                      <p className="text-white font-bold">{user.email}</p>
                   </div>
                   <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                      <p className="text-[9px] text-zinc-500 font-black uppercase mb-1">Address</p>
                      <p className="text-white font-bold">{user.address?.street || 'Not Set'}</p>
                      <p className="text-zinc-400 text-xs">{user.address?.city} {user.address?.postcode}</p>
                   </div>
                   <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                      <p className="text-[9px] text-zinc-500 font-black uppercase mb-1">Bank Details (Payroll)</p>
                      <p className="text-white font-bold">{user.bankDetails?.accountName || 'Not Set'}</p>
                      <p className="text-zinc-400 text-xs font-mono">**** {user.bankDetails?.accountNumber.slice(-4)}</p>
                   </div>
                </div>
             </div>
             
             <div className="space-y-6">
                <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-3xl p-8 text-black shadow-xl">
                   <h3 className="text-xl font-black uppercase italic tracking-tighter mb-2">Crew Portal ID</h3>
                   <div className="bg-white/90 p-4 rounded-xl mb-4 font-mono text-center tracking-[0.2em] font-bold text-xl">
                      {user.id.toUpperCase()}
                   </div>
                   <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Show this QR code at security checkpoints for automated clock-in.</p>
                </div>
                
                <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
                   <h3 className="text-sm font-black text-white uppercase tracking-widest mb-4">Compliance Status</h3>
                   <div className="space-y-3">
                      <div className="flex justify-between items-center p-3 bg-zinc-950 rounded-xl border border-zinc-800">
                         <span className="text-xs text-zinc-400 font-bold uppercase">Safety Test</span>
                         <span className={`text-[10px] px-2 py-0.5 rounded font-black uppercase ${user.testPassed ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>{user.testPassed ? 'Valid' : 'Expired'}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-zinc-950 rounded-xl border border-zinc-800">
                         <span className="text-xs text-zinc-400 font-bold uppercase">Tax Declaration</span>
                         <span className={`text-[10px] px-2 py-0.5 rounded font-black uppercase ${user.declarationsSigned ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>{user.declarationsSigned ? 'Signed' : 'Pending'}</span>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        )}

        {/* TIMESHEETS TAB */}
        {activeTab === 'timesheets' && (
           <div className="space-y-6">
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
                <div className="p-6 border-b border-zinc-800">
                   <h3 className="text-xl font-black text-white uppercase italic tracking-tight">Work History & Hours</h3>
                </div>
                <div className="overflow-x-auto">
                   <table className="w-full text-left">
                      <thead className="bg-zinc-800/50">
                         <tr className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">
                            <th className="px-6 py-4 italic">Date / Job</th>
                            <th className="px-6 py-4 italic">Clock Activity</th>
                            <th className="px-6 py-4 italic text-right">Scheduled</th>
                            <th className="px-6 py-4 italic text-right">Actual Recorded</th>
                            <th className="px-6 py-4 italic text-right">Est. Gross Pay</th>
                         </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800">
                         {applications
                            .filter(app => app.status === 'accepted')
                            .map(app => {
                               const shift = shifts.find(s => s.id === app.shiftId);
                               if (!shift) return null;
                               
                               const { scheduledNet, actualHours, firstClockIn, lastClockOut, isLive } = calculateShiftHours(
                                   shift.id, shift.startTime, shift.endTime, shift.breakDuration || 0
                               );
                               
                               const estPay = actualHours * shift.payRate;

                               return (
                                  <tr key={app.id} className="hover:bg-zinc-800/20">
                                     <td className="px-6 py-4">
                                        <p className="text-white text-xs font-black uppercase">{new Date(shift.startTime).toLocaleDateString()}</p>
                                        <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-tight">{shift.title}</p>
                                     </td>
                                     <td className="px-6 py-4">
                                        {firstClockIn ? (
                                           <div className="text-[10px] font-mono text-zinc-400">
                                              <p>IN: {new Date(firstClockIn).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                                              {lastClockOut && <p>OUT: {new Date(lastClockOut).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>}
                                              {isLive && <p className="text-green-500 animate-pulse font-bold">Currently Active</p>}
                                           </div>
                                        ) : (
                                           <span className="text-[10px] text-zinc-600 font-bold uppercase italic">No Logs</span>
                                        )}
                                     </td>
                                     <td className="px-6 py-4 text-right">
                                        <p className="text-zinc-400 text-xs font-mono">{scheduledNet.toFixed(1)}h</p>
                                     </td>
                                     <td className="px-6 py-4 text-right">
                                        <p className={`text-xs font-mono font-bold ${actualHours > scheduledNet ? 'text-green-500' : actualHours < scheduledNet && actualHours > 0 ? 'text-red-500' : 'text-white'}`}>
                                            {actualHours.toFixed(1)}h
                                        </p>
                                     </td>
                                     <td className="px-6 py-4 text-right">
                                        <p className="text-yellow-500 font-black italic">£{estPay.toFixed(2)}</p>
                                     </td>
                                  </tr>
                               );
                            })}
                            {applications.filter(a => a.status === 'accepted').length === 0 && (
                               <tr><td colSpan={5} className="p-8 text-center text-zinc-600 font-black italic uppercase">No completed shifts found.</td></tr>
                            )}
                      </tbody>
                   </table>
                </div>
              </div>
           </div>
        )}

        {/* LEAVE TAB */}
        {activeTab === 'leave' && (
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1 bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                 <h3 className="text-lg font-black text-white uppercase italic mb-6">Request Time Off</h3>
                 <form onSubmit={handleLeaveSubmit} className="space-y-4">
                    <div>
                       <label className="text-[10px] font-black text-zinc-500 uppercase">Leave Type</label>
                       <select 
                          value={leaveForm.type}
                          onChange={(e) => setLeaveForm({...leaveForm, type: e.target.value})}
                          className="w-full bg-zinc-950 border border-zinc-800 text-white p-3 rounded-lg mt-1 outline-none focus:border-yellow-500"
                       >
                          <option value="holiday">Holiday</option>
                          <option value="sickness">Sickness</option>
                          <option value="compassionate">Compassionate</option>
                       </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                          <label className="text-[10px] font-black text-zinc-500 uppercase">From</label>
                          <input type="date" required value={leaveForm.start} onChange={(e) => setLeaveForm({...leaveForm, start: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 text-white p-3 rounded-lg mt-1 outline-none focus:border-yellow-500" />
                       </div>
                       <div>
                          <label className="text-[10px] font-black text-zinc-500 uppercase">To</label>
                          <input type="date" required value={leaveForm.end} onChange={(e) => setLeaveForm({...leaveForm, end: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 text-white p-3 rounded-lg mt-1 outline-none focus:border-yellow-500" />
                       </div>
                    </div>
                    <div>
                       <label className="text-[10px] font-black text-zinc-500 uppercase">Reason (Optional)</label>
                       <textarea value={leaveForm.reason} onChange={(e) => setLeaveForm({...leaveForm, reason: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 text-white p-3 rounded-lg mt-1 outline-none focus:border-yellow-500 h-24"></textarea>
                    </div>
                    <Button fullWidth className="uppercase font-black italic">Submit Request</Button>
                 </form>
              </div>
              <div className="lg:col-span-2 space-y-4">
                 <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest">History & Status</h3>
                 {leaveRequests.length > 0 ? leaveRequests.map(req => (
                    <div key={req.id} className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex justify-between items-center">
                       <div>
                          <p className="text-white font-black uppercase italic text-lg">{req.type}</p>
                          <p className="text-zinc-500 text-xs font-bold uppercase">{new Date(req.startDate).toLocaleDateString()} — {new Date(req.endDate).toLocaleDateString()}</p>
                       </div>
                       <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          req.status === 'approved' ? 'bg-green-500/10 text-green-500' :
                          req.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500' : 'bg-red-500/10 text-red-500'
                       }`}>
                          {req.status}
                       </span>
                    </div>
                 )) : (
                    <div className="bg-zinc-900 p-8 rounded-2xl border border-zinc-800 text-center opacity-50">
                       <p className="text-zinc-500 italic font-bold">No leave requests found.</p>
                    </div>
                 )}
                 
                 <div className="grid grid-cols-3 gap-4 mt-8">
                    <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 text-center">
                       <p className="text-[10px] text-zinc-500 font-black uppercase">Allowance</p>
                       <p className="text-2xl text-white font-black italic">28</p>
                    </div>
                    <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 text-center">
                       <p className="text-[10px] text-zinc-500 font-black uppercase">Taken</p>
                       <p className="text-2xl text-white font-black italic">{leaveRequests.filter(l => l.status === 'approved').length}</p>
                    </div>
                    <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 text-center">
                       <p className="text-[10px] text-zinc-500 font-black uppercase">Remaining</p>
                       <p className="text-2xl text-yellow-500 font-black italic">{28 - leaveRequests.filter(l => l.status === 'approved').length}</p>
                    </div>
                 </div>
              </div>
           </div>
        )}

        {/* EXPENSES TAB */}
        {activeTab === 'expenses' && (
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1 bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                 <h3 className="text-lg font-black text-white uppercase italic mb-6">New Expense Claim</h3>
                 <form onSubmit={handleExpenseSubmit} className="space-y-4">
                    <div>
                       <label className="text-[10px] font-black text-zinc-500 uppercase">Category</label>
                       <select 
                          value={expenseForm.category}
                          onChange={(e) => setExpenseForm({...expenseForm, category: e.target.value})}
                          className="w-full bg-zinc-950 border border-zinc-800 text-white p-3 rounded-lg mt-1 outline-none focus:border-yellow-500"
                       >
                          <option value="travel">Travel</option>
                          <option value="mileage">Mileage (45p/mile)</option>
                          <option value="food">Per Diems / Food</option>
                          <option value="equipment">Equipment Purchase</option>
                       </select>
                    </div>
                    <div>
                       <label className="text-[10px] font-black text-zinc-500 uppercase">Amount (£)</label>
                       <input type="number" required step="0.01" value={expenseForm.amount} onChange={(e) => setExpenseForm({...expenseForm, amount: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 text-white p-3 rounded-lg mt-1 outline-none focus:border-yellow-500" placeholder="0.00" />
                    </div>
                    <div>
                       <label className="text-[10px] font-black text-zinc-500 uppercase">Description</label>
                       <input type="text" required value={expenseForm.desc} onChange={(e) => setExpenseForm({...expenseForm, desc: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 text-white p-3 rounded-lg mt-1 outline-none focus:border-yellow-500" placeholder="e.g. Train to Manchester" />
                    </div>
                    <div>
                       <label className="text-[10px] font-black text-zinc-500 uppercase">Receipt Upload</label>
                       <div className="w-full bg-zinc-950 border border-zinc-800 border-dashed rounded-lg p-6 text-center text-zinc-600 text-xs cursor-pointer hover:border-zinc-600 transition-colors">
                          Click to upload receipt
                       </div>
                    </div>
                    <Button fullWidth className="uppercase font-black italic">Submit Claim</Button>
                 </form>
              </div>
              
              <div className="lg:col-span-2 space-y-4">
                 <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest">Recent Claims</h3>
                 {expenses.length > 0 ? expenses.map(exp => (
                    <div key={exp.id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center justify-between">
                       <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center text-lg">
                             {exp.category === 'travel' ? '🚆' : exp.category === 'food' ? '🍔' : '📄'}
                          </div>
                          <div>
                             <p className="text-white font-bold text-sm">{exp.description}</p>
                             <p className="text-zinc-500 text-[10px] font-black uppercase">{new Date(exp.date).toLocaleDateString()} • {exp.category}</p>
                          </div>
                       </div>
                       <div className="text-right">
                          <p className="text-white font-black italic">£{exp.amount.toFixed(2)}</p>
                          <span className={`text-[9px] font-black uppercase ${exp.status === 'pending' ? 'text-yellow-500' : 'text-green-500'}`}>{exp.status}</span>
                       </div>
                    </div>
                 )) : (
                    <div className="bg-zinc-900 p-8 rounded-2xl border border-zinc-800 text-center opacity-50">
                       <p className="text-zinc-500 italic font-bold">No expense claims found.</p>
                    </div>
                 )}
              </div>
           </div>
        )}

        {/* SKILLS TAB */}
        {activeTab === 'skills' && (
           <div className="space-y-6">
              <div className="flex justify-between items-center bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
                 <div>
                    <h3 className="text-xl font-black text-white uppercase italic tracking-tight">Skills Matrix</h3>
                    <p className="text-zinc-500 text-xs font-medium">Manage your qualifications to unlock specific roles.</p>
                 </div>
                 <Button onClick={() => setIsAddingSkill(true)} className="text-xs uppercase font-black">+ Add Qualification</Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {skills.map(skill => (
                    <div key={skill.id} className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl relative overflow-hidden group hover:border-zinc-700 transition-all">
                       {skill.verified && <div className="absolute top-0 right-0 bg-green-500 text-black text-[9px] font-black uppercase px-3 py-1 rounded-bl-xl">Verified</div>}
                       <div className="mb-4">
                           <h4 className="text-lg font-black text-white uppercase italic leading-tight">{skill.name}</h4>
                           <p className={`text-[10px] font-bold uppercase mt-1 ${skill.verified ? 'text-zinc-500' : 'text-yellow-500'}`}>
                               {skill.verified ? `Expires: ${skill.expiryDate || 'Never'}` : 'Verification Pending'}
                           </p>
                       </div>
                       <div className="flex gap-2">
                          <button className="flex-1 bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 text-white text-[9px] font-black uppercase py-2 rounded transition-colors">View Cert</button>
                       </div>
                    </div>
                 ))}
                 
                 <div onClick={() => setIsAddingSkill(true)} className="bg-zinc-900/50 border border-zinc-800 border-dashed p-6 rounded-2xl flex flex-col items-center justify-center text-center hover:bg-zinc-900 transition-colors cursor-pointer group">
                    <div className="w-12 h-12 rounded-full bg-zinc-800 text-zinc-500 group-hover:bg-yellow-500 group-hover:text-black flex items-center justify-center text-2xl mb-2 transition-colors">+</div>
                    <p className="text-zinc-500 text-xs font-black uppercase">Upload New Cert</p>
                 </div>
              </div>

              {/* Add Skill Modal */}
              {isAddingSkill && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-lg rounded-2xl p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-200">
                          <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter">Add Qualification</h3>
                          <form onSubmit={handleAddSkill} className="space-y-4">
                              <div>
                                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Qualification Type</label>
                                  <select required value={skillForm.name} onChange={(e) => setSkillForm({...skillForm, name: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 text-white p-3 rounded-lg outline-none focus:ring-1 focus:ring-yellow-500">
                                      <option value="">Select Qualification...</option>
                                      {STANDARD_QUALIFICATIONS.map(q => <option key={q} value={q}>{q}</option>)}
                                      <option value="Other">Other (Specify)</option>
                                  </select>
                              </div>
                              
                              {skillForm.name === 'Other' && (
                                  <div>
                                     <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Custom Name</label>
                                     <input type="text" required value={skillForm.customName} onChange={e => setSkillForm({...skillForm, customName: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 text-white p-3 rounded-lg outline-none focus:ring-1 focus:ring-yellow-500" placeholder="e.g. Pyro Safety Level 1" />
                                  </div>
                              )}

                              <div>
                                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Expiry Date</label>
                                  <input type="date" value={skillForm.expiryDate} onChange={(e) => setSkillForm({...skillForm, expiryDate: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 text-white p-3 rounded-lg outline-none focus:ring-1 focus:ring-yellow-500" />
                              </div>

                              <div className="pt-4 flex gap-4">
                                  <Button fullWidth type="submit" className="uppercase font-black italic">Save & Upload</Button>
                                  <Button fullWidth variant="secondary" type="button" onClick={() => setIsAddingSkill(false)} className="uppercase font-black italic">Cancel</Button>
                              </div>
                          </form>
                      </div>
                  </div>
              )}
           </div>
        )}
      </div>
    </div>
  );
};
