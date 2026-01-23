
import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { Shift, ShiftApplication, ShiftRole } from '../types';
import { db } from '../services/db';

export const Shifts: React.FC = () => {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [applications, setApplications] = useState<ShiftApplication[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'matrix' | 'list'>('grid');
  const [focusShift, setFocusShift] = useState<Shift | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const user = db.getCurrentUser();

  const loadData = () => {
    setShifts(db.getShifts());
    const registry = db.getApplications();
    setApplications(registry.filter((a: ShiftApplication) => a.userId === user?.id));
  };

  useEffect(() => {
    // 1. Load local data instantly
    loadData();
    setIsLoading(true);

    // 2. Fetch latest from cloud and reload
    db.refresh().then(() => {
        loadData();
        setIsLoading(false);
    });
  }, [user?.id]);

  if (!user) return null;

  const handleApply = (shiftId: string, roleName: string) => {
    const newApp: ShiftApplication = {
      id: Math.random().toString(36).substr(2, 9),
      shiftId,
      userId: user.id,
      userName: user.name,
      roleAppliedFor: roleName,
      status: 'pending',
      appliedAt: new Date().toISOString()
    };
    
    db.saveApplication(newApp);
    setApplications(prev => [...prev, newApp]);
  };

  const isApplied = (shiftId: string) => {
    return applications.find(a => a.shiftId === shiftId);
  };

  // FocusMode Component (Modal)
  const FocusModal = ({ shift, onClose }: { shift: Shift, onClose: () => void }) => {
    const app = isApplied(shift.id);
    
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-zinc-900 border border-zinc-800 w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
          {/* Header */}
          <div className="h-32 bg-zinc-800 relative flex items-end p-8">
             <img src={`https://picsum.photos/seed/${shift.id}/800/200`} className="absolute inset-0 w-full h-full object-cover opacity-20" alt="header" />
             <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 to-transparent"></div>
             <div className="relative z-10 w-full flex justify-between items-end">
                <div>
                  <div className="flex gap-2 mb-2">
                    <span className="bg-yellow-500 text-black px-2 py-0.5 rounded font-black text-[10px] uppercase tracking-widest">{shift.client}</span>
                    <span className="bg-zinc-700 text-white px-2 py-0.5 rounded font-black text-[10px] uppercase tracking-widest">{shift.jobType}</span>
                  </div>
                  <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter">{shift.title}</h2>
                  <p className="text-[10px] font-mono text-zinc-400 mt-1">JOB #{shift.jobNumber}</p>
                </div>
                <button onClick={onClose} className="bg-zinc-800 hover:bg-zinc-700 text-white rounded-full p-2 w-10 h-10 flex items-center justify-center transition-colors">✕</button>
             </div>
          </div>

          <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
             <div className="lg:col-span-2 space-y-8">
                <section>
                   <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-4 border-b border-zinc-800 pb-2">Logistics</h3>
                   <div className="grid grid-cols-2 gap-4">
                      <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl">
                         <p className="text-[10px] text-zinc-600 font-black uppercase">Venue</p>
                         <p className="text-white font-bold">{shift.venue}</p>
                         <p className="text-zinc-400 text-xs">{shift.location.address}</p>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl">
                         <p className="text-[10px] text-zinc-600 font-black uppercase">Timing</p>
                         <p className="text-white font-bold">{new Date(shift.startTime).toLocaleDateString()}</p>
                         <p className="text-zinc-400 text-xs">{new Date(shift.startTime).toLocaleTimeString()} - {new Date(shift.endTime).toLocaleTimeString()}</p>
                      </div>
                   </div>
                   <div className="mt-4 bg-zinc-950 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                        <div>
                            <p className="text-[10px] text-zinc-600 font-black uppercase">Uniform</p>
                            <p className="text-white font-bold text-sm">{shift.uniform || 'Show Blacks'}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-[10px] text-zinc-600 font-black uppercase">Break</p>
                            <p className="text-white font-bold text-sm">{shift.breakDuration} mins</p>
                        </div>
                   </div>
                   <div className="mt-4 bg-zinc-950 border border-zinc-800 p-4 rounded-xl">
                      <p className="text-[10px] text-zinc-600 font-black uppercase mb-1">Brief</p>
                      <p className="text-zinc-300 text-sm leading-relaxed">{shift.description}</p>
                   </div>
                </section>

                <section>
                   <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-4 border-b border-zinc-800 pb-2">Role Matrix & Availability</h3>
                   <div className="space-y-2">
                      {shift.roles.map((role, idx) => {
                        const filledCount = role.filledBy.length;
                        const total = role.qty;
                        const percent = (filledCount / total) * 100;
                        
                        return (
                          <div key={idx} className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 flex justify-between items-center group hover:border-zinc-700 transition-all">
                             <div>
                                <p className="text-white font-black uppercase italic">{role.roleName}</p>
                                <div className="w-32 h-1.5 bg-zinc-800 rounded-full mt-2 overflow-hidden">
                                   <div className="h-full bg-yellow-500" style={{ width: `${percent}%` }}></div>
                                </div>
                                <p className="text-[9px] text-zinc-500 font-mono mt-1">{filledCount}/{total} Filled</p>
                             </div>
                             <div>
                                {app ? (
                                  <span className="text-xs font-bold text-zinc-500 uppercase">
                                    {app.status === 'pending' ? 'Application Pending' : 'Assigned'}
                                  </span>
                                ) : (
                                  <Button 
                                    onClick={() => handleApply(shift.id, role.roleName)} 
                                    className="text-[10px] px-3 py-1 uppercase font-black"
                                    disabled={filledCount >= total}
                                  >
                                    {filledCount >= total ? 'Full' : 'Apply'}
                                  </Button>
                                )}
                             </div>
                          </div>
                        );
                      })}
                   </div>
                </section>
             </div>

             <div className="space-y-6">
                <div className="bg-zinc-800/50 p-6 rounded-2xl border border-zinc-700">
                   <p className="text-[10px] text-zinc-400 font-black uppercase tracking-widest mb-2">Estimated Earnings</p>
                   <p className="text-4xl font-black text-white italic tracking-tighter">£{shift.payRate * 8}</p>
                   <p className="text-xs text-zinc-500 mt-1">Based on 8 hours @ £{shift.payRate}/hr</p>
                </div>

                <div className="bg-zinc-950 p-6 rounded-2xl border border-zinc-800">
                   <h4 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-4">Production Docs</h4>
                   <div className="space-y-2">
                      {shift.documents && shift.documents.length > 0 ? shift.documents.map(doc => (
                         <div key={doc.id} className="flex items-center gap-3 text-xs text-zinc-300 p-2 hover:bg-zinc-900 rounded cursor-pointer">
                            <span className="text-lg">📄</span>
                            <span className="flex-1 font-medium">{doc.name}</span>
                            {doc.requiredForCrew && <span className="text-[8px] bg-red-500/20 text-red-500 px-1 rounded font-bold">REQ</span>}
                         </div>
                      )) : <p className="text-zinc-600 text-xs italic">No documents released yet.</p>}
                   </div>
                </div>
             </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between md:items-end gap-4 border-b border-zinc-800 pb-6">
        <div>
          <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">Schedule & Matrix</h1>
          <p className="text-zinc-500 font-medium">Global event visibility and crew allocation. {isLoading && <span className="text-yellow-500 text-xs animate-pulse ml-2">↻ Syncing...</span>}</p>
        </div>
        
        <div className="flex bg-zinc-900 p-1 rounded-lg border border-zinc-800">
           <button onClick={() => setViewMode('grid')} className={`px-4 py-2 rounded text-[10px] font-black uppercase transition-colors ${viewMode === 'grid' ? 'bg-yellow-500 text-black' : 'text-zinc-500 hover:text-white'}`}>Grid</button>
           <button onClick={() => setViewMode('matrix')} className={`px-4 py-2 rounded text-[10px] font-black uppercase transition-colors ${viewMode === 'matrix' ? 'bg-yellow-500 text-black' : 'text-zinc-500 hover:text-white'}`}>Matrix</button>
           <button onClick={() => setViewMode('list')} className={`px-4 py-2 rounded text-[10px] font-black uppercase transition-colors ${viewMode === 'list' ? 'bg-yellow-500 text-black' : 'text-zinc-500 hover:text-white'}`}>List</button>
        </div>
      </div>

      {!isLoading && shifts.length === 0 && (
          <div className="p-12 text-center border-2 border-dashed border-zinc-800 rounded-3xl">
              <h2 className="text-xl font-black text-zinc-600 uppercase italic">No Available Shifts</h2>
              <p className="text-zinc-500 mt-2">Check back later or contact admin.</p>
          </div>
      )}

      {viewMode === 'matrix' && shifts.length > 0 && (
         <div className="overflow-x-auto rounded-2xl border border-zinc-800 shadow-2xl">
            <table className="w-full text-left bg-zinc-900">
               <thead>
                  <tr className="bg-zinc-950 text-zinc-500 text-[10px] font-black uppercase tracking-widest border-b border-zinc-800">
                     <th className="px-6 py-4 min-w-[200px]">Event / Client</th>
                     <th className="px-6 py-4">Status</th>
                     <th className="px-6 py-4">Total Roles</th>
                     <th className="px-6 py-4 text-center">Crewing Progress</th>
                     <th className="px-6 py-4 text-right">Action</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-zinc-800">
                  {shifts.map(shift => {
                     const totalRoles = shift.roles.reduce((acc, r) => acc + r.qty, 0);
                     const filledRoles = shift.roles.reduce((acc, r) => acc + r.filledBy.length, 0);
                     const progress = totalRoles > 0 ? (filledRoles / totalRoles) * 100 : 0;
                     
                     return (
                        <tr key={shift.id} onClick={() => setFocusShift(shift)} className="hover:bg-zinc-800/50 cursor-pointer group transition-colors">
                           <td className="px-6 py-4">
                              <p className="text-white font-black uppercase italic tracking-tight">{shift.title}</p>
                              <p className="text-[10px] text-zinc-500 font-bold uppercase">{shift.client} • {new Date(shift.startTime).toLocaleDateString()}</p>
                           </td>
                           <td className="px-6 py-4">
                              <span className="bg-zinc-800 text-zinc-300 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border border-zinc-700">{shift.status}</span>
                           </td>
                           <td className="px-6 py-4 text-sm font-mono text-zinc-400">
                              {shift.roles.map(r => r.roleName).join(', ')}
                           </td>
                           <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                 <div className="flex-1 h-2 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                                    <div className={`h-full ${progress === 100 ? 'bg-green-500' : 'bg-yellow-500'}`} style={{ width: `${progress}%` }}></div>
                                 </div>
                                 <span className="text-[9px] font-mono text-zinc-500">{filledRoles}/{totalRoles}</span>
                              </div>
                           </td>
                           <td className="px-6 py-4 text-right">
                              <span className="text-yellow-500 opacity-0 group-hover:opacity-100 text-[10px] font-black uppercase tracking-widest transition-opacity">Focus Mode →</span>
                           </td>
                        </tr>
                     )
                  })}
               </tbody>
            </table>
         </div>
      )}

      {viewMode === 'grid' && (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {shifts.map(shift => {
               const app = isApplied(shift.id);
               return (
                  <div key={shift.id} onClick={() => setFocusShift(shift)} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden hover:border-yellow-500/50 hover:shadow-[0_0_30px_rgba(234,179,8,0.1)] transition-all cursor-pointer group flex flex-col h-full">
                     <div className="h-24 bg-zinc-800 relative">
                        <div className={`absolute top-3 right-3 px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest z-10 ${app ? 'bg-green-500 text-black' : 'bg-black/50 text-white backdrop-blur-md'}`}>
                           {app ? 'Applied' : shift.jobType}
                        </div>
                        <img src={`https://picsum.photos/seed/${shift.id}/400/200`} className="w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-opacity" alt="cover" />
                     </div>
                     <div className="p-5 flex-1 flex flex-col">
                        <div className="mb-4">
                           <p className="text-[9px] text-yellow-500 font-black uppercase tracking-widest mb-1">{new Date(shift.startTime).toLocaleDateString()}</p>
                           <h3 className="text-lg font-black text-white uppercase italic leading-tight">{shift.title}</h3>
                           <p className="text-xs text-zinc-500 mt-1 font-bold">{shift.venue}</p>
                        </div>
                        
                        <div className="space-y-2 mb-4 flex-1">
                           {shift.roles.slice(0, 2).map((r, i) => (
                              <div key={i} className="flex justify-between text-[10px] uppercase font-bold border-b border-zinc-800/50 pb-1">
                                 <span className="text-zinc-400">{r.roleName}</span>
                                 <span className={r.filledBy.length >= r.qty ? 'text-green-500' : 'text-zinc-600'}>
                                    {r.filledBy.length}/{r.qty}
                                 </span>
                              </div>
                           ))}
                           {shift.roles.length > 2 && <p className="text-[9px] text-zinc-600 italic">+ {shift.roles.length - 2} more roles</p>}
                        </div>

                        <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest text-zinc-500 group-hover:text-white transition-colors">
                           <span>More Info</span>
                           <span>→</span>
                        </div>
                     </div>
                  </div>
               );
            })}
         </div>
      )}

      {viewMode === 'list' && (
         <div className="space-y-4">
            {shifts.map(shift => (
               <div key={shift.id} onClick={() => setFocusShift(shift)} className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl flex flex-col md:flex-row items-center justify-between gap-6 hover:bg-zinc-800 transition-colors cursor-pointer">
                  <div className="flex items-center gap-6">
                     <div className="w-16 h-16 bg-zinc-800 rounded-lg flex flex-col items-center justify-center border border-zinc-700 text-zinc-400">
                        <span className="text-xs font-black uppercase">{new Date(shift.startTime).toLocaleString('default', { month: 'short' })}</span>
                        <span className="text-2xl font-black text-white">{new Date(shift.startTime).getDate()}</span>
                     </div>
                     <div>
                        <h3 className="text-xl font-black text-white uppercase italic tracking-tight">{shift.title}</h3>
                        <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest">{shift.venue} • {shift.client}</p>
                     </div>
                  </div>
                  <div className="flex gap-3">
                     {shift.roles.map((r, i) => (
                        <div key={i} className="hidden md:block bg-zinc-950 px-3 py-1.5 rounded border border-zinc-800">
                           <p className="text-[8px] text-zinc-500 font-black uppercase">{r.roleName}</p>
                           <p className="text-xs text-zinc-300 font-bold text-center">{r.qty - r.filledBy.length} Open</p>
                        </div>
                     ))}
                  </div>
               </div>
            ))}
         </div>
      )}

      {focusShift && <FocusModal shift={focusShift} onClose={() => setFocusShift(null)} />}
    </div>
  );
};
