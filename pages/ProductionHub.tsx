
import React, { useState, useEffect } from 'react';
import { EventDocument, Shift } from '../types';
import { db } from '../services/db';

export const ProductionHub: React.FC = () => {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [selectedShiftId, setSelectedShiftId] = useState<string>('');
  const user = db.getCurrentUser();

  useEffect(() => {
    // Load shifts from DB service
    const loadData = () => {
        const dbShifts = db.getShifts();
        setShifts(dbShifts);
        if (dbShifts.length > 0 && !selectedShiftId) {
            setSelectedShiftId(dbShifts[0].id);
        }
    };

    loadData();
    db.refresh().then(loadData);
  }, []); // Only run once on mount

  if (!user) return null;
  
  const selectedShift = shifts.find(s => s.id === selectedShiftId);
  const docs = selectedShift?.documents || [];

  const handleSignDocument = (docId: string) => {
    if (!selectedShift) return;
    if (!window.confirm("Confirming you have read and understood this document.")) return;

    // 1. Create updated shift object
    const updatedShift: Shift = {
      ...selectedShift,
      documents: selectedShift.documents.map(d => {
        if (d.id === docId && !d.signedByUsers.includes(user.id)) {
           return { ...d, signedByUsers: [...d.signedByUsers, user.id] };
        }
        return d;
      })
    };

    // 2. Update local state
    setShifts(shifts.map(s => s.id === selectedShiftId ? updatedShift : s));

    // 3. Persist to Cloud via granular update
    db.saveShift(updatedShift);
  };

  return (
    <div className="pb-20 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-zinc-800 pb-6">
         <div>
            <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">Production Hub</h1>
            <p className="text-zinc-500 font-medium">Central repository for CDM, RAMS, and Call Sheets.</p>
         </div>
         <div className="w-full md:w-auto">
            <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Select Active Production</label>
            <select 
               value={selectedShiftId} 
               onChange={(e) => setSelectedShiftId(e.target.value)}
               className="bg-zinc-900 border border-zinc-800 text-white px-4 py-2 rounded-lg text-sm font-bold w-full md:w-64 outline-none focus:border-yellow-500"
            >
               {shifts.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
         </div>
      </div>

      {selectedShift && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           {/* Stats Cards */}
           <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
              <h3 className="text-zinc-500 text-xs font-black uppercase tracking-widest mb-2">Pending Signatures</h3>
              <p className="text-4xl text-yellow-500 font-black italic">
                {docs.filter(d => d.requiredForCrew && !d.signedByUsers.includes(user.id)).length}
              </p>
              <p className="text-zinc-600 text-[10px] mt-2 font-bold uppercase">Action Required</p>
           </div>
           <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
              <h3 className="text-zinc-500 text-xs font-black uppercase tracking-widest mb-2">Total Documents</h3>
              <p className="text-4xl text-white font-black italic">{docs.length}</p>
           </div>
           <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
              <h3 className="text-zinc-500 text-xs font-black uppercase tracking-widest mb-2">My Compliance</h3>
              <p className="text-4xl text-green-500 font-black italic">
                 {docs.length > 0 
                   ? Math.round((docs.filter(d => !d.requiredForCrew || d.signedByUsers.includes(user.id)).length / docs.length) * 100) 
                   : 100}%
              </p>
              <p className="text-zinc-600 text-[10px] mt-2 font-bold uppercase">Ready Status</p>
           </div>
        </div>
      )}

      {/* Documents List */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-xl">
         <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
            <h2 className="text-xl font-black text-white uppercase italic tracking-tight">Project Documentation</h2>
            {user.role === 'admin' && (
              <button className="bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2 rounded-lg text-xs font-black uppercase transition-colors">Upload New</button>
            )}
         </div>
         
         {docs.length > 0 ? (
            <div className="divide-y divide-zinc-800">
               {docs.map(doc => {
                  const isSigned = doc.signedByUsers.includes(user.id);
                  return (
                    <div key={doc.id} className="p-6 flex items-center justify-between hover:bg-zinc-800/30 transition-colors group">
                       <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${
                             doc.type === 'RAMS' ? 'bg-red-500/20 text-red-500' : 
                             doc.type === 'CALL_SHEET' ? 'bg-blue-500/20 text-blue-500' : 'bg-zinc-800 text-zinc-400'
                          }`}>
                             {doc.type === 'RAMS' ? '⚠️' : doc.type === 'CALL_SHEET' ? '📋' : '📄'}
                          </div>
                          <div>
                             <h4 className="text-white font-bold text-sm">{doc.name}</h4>
                             <p className="text-zinc-500 text-[10px] font-black uppercase">{doc.type} • Required: {doc.requiredForCrew ? 'YES' : 'NO'}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-4">
                          {doc.requiredForCrew && !isSigned && (
                             <button onClick={() => handleSignDocument(doc.id)} className="bg-yellow-500 hover:bg-yellow-400 text-black px-4 py-2 rounded text-[10px] font-black uppercase transition-colors">
                               Sign Now
                             </button>
                          )}
                          {doc.requiredForCrew && isSigned && (
                            <span className="text-green-500 text-[10px] font-black uppercase flex items-center gap-1">
                              ✓ Signed
                            </span>
                          )}
                          <button className="text-zinc-400 hover:text-white transition-colors text-xs font-black uppercase tracking-widest border border-zinc-700 px-3 py-2 rounded hover:bg-zinc-800">View PDF</button>
                       </div>
                    </div>
                  );
               })}
            </div>
         ) : (
            <div className="p-12 text-center">
               <p className="text-zinc-600 font-black uppercase italic text-lg opacity-50">No documentation uploaded for this event yet.</p>
            </div>
         )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
         <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl">
            <h3 className="text-lg font-black text-white uppercase italic mb-4">Site Safety Briefing</h3>
            <p className="text-zinc-400 text-sm leading-relaxed mb-6">
               Ensure all crew members have read the Site Specific RAMS before entering the loading bay. Hard hats and steel toe caps are mandatory during load-in and load-out. High vis vests must be worn when plant machinery is operating.
            </p>
            <button className="w-full bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-xl font-black uppercase text-xs transition-colors">Download Safety Briefing PDF</button>
         </div>
         <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl">
            <h3 className="text-lg font-black text-white uppercase italic mb-4">Contact Sheet</h3>
            <div className="space-y-4">
               <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
                  <span className="text-zinc-400 text-xs font-bold uppercase">Production Manager</span>
                  <span className="text-white text-xs font-mono">07700 900 123</span>
               </div>
               <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
                  <span className="text-zinc-400 text-xs font-bold uppercase">Site Health & Safety</span>
                  <span className="text-white text-xs font-mono">07700 900 456</span>
               </div>
               <div className="flex justify-between items-center">
                  <span className="text-zinc-400 text-xs font-bold uppercase">Technical Director</span>
                  <span className="text-white text-xs font-mono">07700 900 789</span>
               </div>
            </div>
         </div>
      </div>
    </div>
  );
};
