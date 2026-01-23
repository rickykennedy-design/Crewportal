
import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { Shift, ClockLog, ShiftApplication } from '../types';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../services/db';

export const Dashboard: React.FC = () => {
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [recentLogs, setRecentLogs] = useState<ClockLog[]>([]);
  const [allMyApplications, setAllMyApplications] = useState<ShiftApplication[]>([]);
  const [availableShifts, setAvailableShifts] = useState<Shift[]>([]); 
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [earnings, setEarnings] = useState(0);
  const navigate = useNavigate();

  const user = db.getCurrentUser();
  const activeShiftKey = `active_shift_${user?.id}`;

  useEffect(() => {
    if (!user) return;

    // Load Data Helper
    const loadData = () => {
        const shifts = db.getShifts();
        const registry = db.getApplications();
        const myApps = registry.filter((a: ShiftApplication) => a.userId === user.id);
        const logs = db.getLogs();

        setAvailableShifts(shifts);
        setAllMyApplications(myApps);
        setRecentLogs(logs.filter((l: ClockLog) => l.userId === user.id).slice(-5).reverse());

        // Earnings Calculation
        let totalEarnings = 0;
        myApps.forEach(app => {
            if (app.status === 'accepted') {
                const shift = shifts.find(s => s.id === app.shiftId);
                if (shift) {
                    const start = new Date(shift.startTime).getTime();
                    const end = new Date(shift.endTime).getTime();
                    const hours = (end - start) / (1000 * 60 * 60);
                    const breakHrs = (shift.breakDuration || 0) / 60;
                    totalEarnings += (hours - breakHrs) * shift.payRate;
                }
            }
        });
        setEarnings(totalEarnings);
    };

    // 1. Initial Load
    loadData();

    // 2. Cloud Sync
    db.refresh().then(() => {
        loadData();
    });

    const savedActive = localStorage.getItem(activeShiftKey);
    if (savedActive) {
      try {
        setActiveShift(JSON.parse(savedActive));
      } catch (e) {
        localStorage.removeItem(activeShiftKey);
      }
    }
  }, [user?.id, activeShiftKey]);

  if (!user) return null;

  const performClockAction = (type: 'in' | 'out', shift: Shift, coords: { latitude: number, longitude: number }) => {
    const newLog: ClockLog = {
      id: Math.random().toString(36).substr(2, 9),
      shiftId: shift.id,
      userId: user.id,
      type: type,
      timestamp: new Date().toISOString(),
      coords: coords
    };

    db.addLog(newLog);
    setRecentLogs(prev => [newLog, ...prev].slice(0, 5));

    if (type === 'in') {
      setActiveShift(shift);
      localStorage.setItem(activeShiftKey, JSON.stringify(shift));
    } else {
      localStorage.removeItem(activeShiftKey);
      setActiveShift(null);
    }
  };

  const handleClockAction = (type: 'in' | 'out', shift?: Shift) => {
    if (loadingLocation) return;
    
    // Determine target shift
    const targetShift = type === 'in' ? shift : activeShift;
    if (!targetShift) {
      console.error("No target shift determined.");
      return;
    }

    // GPS Check
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by this browser.");
      return;
    }

    setLoadingLocation(true);

    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          performClockAction(type, targetShift, {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude
          });
          setLoadingLocation(false);
        },
        (err) => {
          console.error("GPS Error Details:", { code: err.code, message: err.message });
          setLoadingLocation(false);
          let msg = "Unable to verify location.";
          switch(err.code) {
            case 1: msg = "Location access denied. Please enable location permissions."; break;
            case 2: msg = "Location unavailable. Please check your GPS signal."; break;
            case 3: msg = "Location request timed out. Please try again."; break;
            default: if (err.message) msg = `GPS Error: ${err.message}`; break;
          }
          alert(msg);
        },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
      );
    } catch (e) {
      console.error("Geolocation API Exception:", e);
      setLoadingLocation(false);
      alert("An unexpected error occurred while accessing GPS.");
    }
  };

  const approvedShifts = allMyApplications.filter(a => a.status === 'accepted');

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row items-start md:items-end justify-between border-b border-zinc-900 pb-4 gap-4">
         <div>
            <h3 className="text-3xl font-black text-white italic uppercase tracking-tighter">Command Center</h3>
            <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Overview for {new Date().toLocaleDateString()}</p>
         </div>
         <div className="flex gap-3">
            {user.role === 'admin' && (
              <button onClick={() => navigate('/production')} className="bg-zinc-900 text-white border border-zinc-800 px-4 py-2 rounded-lg text-[10px] font-black hover:bg-zinc-800 transition-all uppercase tracking-widest">
                 Production Docs
              </button>
            )}
            <Link to="/shifts" className="bg-yellow-500 text-black border border-yellow-400 px-4 py-2 rounded-lg text-[10px] font-black hover:bg-yellow-400 transition-all uppercase tracking-widest">
               Matrix View
            </Link>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Main Feed */}
        <div className="lg:col-span-8 space-y-6">
           
           {/* Active Shift Card */}
           {activeShift && (
             <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-2xl p-6 shadow-[0_0_40px_rgba(234,179,8,0.2)] text-black">
                <div className="flex justify-between items-start mb-4">
                   <div>
                      <span className="bg-black/20 text-black px-2 py-0.5 rounded font-black text-[9px] uppercase tracking-widest animate-pulse">● Live Tracking</span>
                      <h2 className="text-3xl font-black uppercase italic tracking-tighter leading-none mt-2">{activeShift.title}</h2>
                      <p className="font-bold text-xs uppercase tracking-wide opacity-80">{activeShift.venue} • {activeShift.client}</p>
                      <p className="text-[10px] font-mono mt-2 bg-black/10 inline-block px-2 rounded">JOB: {activeShift.jobNumber}</p>
                   </div>
                   <div className="text-right">
                      <p className="text-4xl font-black tracking-tighter">ACTIVE</p>
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Status</p>
                   </div>
                </div>
                <div className="flex gap-4">
                   <Button 
                      variant="danger" 
                      onClick={() => handleClockAction('out')} 
                      disabled={loadingLocation}
                      className="bg-black text-white border-none hover:bg-zinc-900 shadow-xl"
                   >
                      {loadingLocation ? 'Syncing...' : 'Clock Out'}
                   </Button>
                   <button className="px-6 py-2 rounded-lg font-black uppercase text-xs border border-black/20 hover:bg-black/10 transition-colors">
                      Report Incident
                   </button>
                </div>
             </div>
           )}

           {/* Upcoming Shifts List */}
           <div>
              <h4 className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-4">Upcoming Assignments</h4>
              {approvedShifts.length > 0 ? approvedShifts.map(app => {
                 const fullShift = availableShifts.find(s => s.id === app.shiftId);
                 if (!fullShift || fullShift.id === activeShift?.id) return null;
                 
                 return (
                    <div key={app.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mb-4 hover:border-zinc-700 transition-all group relative overflow-hidden">
                       <div className="absolute right-0 top-0 bottom-0 w-2 bg-yellow-500 transform translate-x-full group-hover:translate-x-0 transition-transform"></div>
                       <div className="flex justify-between items-center">
                          <div>
                             <div className="flex gap-2 mb-1">
                                <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500">{new Date(fullShift.startTime).toLocaleDateString()}</span>
                                <span className="bg-zinc-800 text-zinc-400 px-1.5 rounded text-[8px] font-black uppercase">{fullShift.jobType}</span>
                             </div>
                             <h3 className="text-xl font-black text-white uppercase italic tracking-tight">{fullShift.title}</h3>
                             <p className="text-xs text-zinc-400 font-bold uppercase">{fullShift.venue} • {app.roleAppliedFor || 'Crew'}</p>
                          </div>
                          <Button 
                             onClick={() => handleClockAction('in', fullShift)} 
                             disabled={loadingLocation || !!activeShift}
                             className="text-[10px] font-black uppercase px-6"
                          >
                             Start Shift
                          </Button>
                       </div>
                    </div>
                 );
              }) : (
                 !activeShift && (
                    <div className="bg-zinc-900 border border-zinc-800 border-dashed rounded-2xl p-12 text-center opacity-50">
                       <p className="text-lg font-black uppercase italic text-zinc-600">No Upcoming Gigs</p>
                       <Link to="/shifts" className="text-xs font-bold text-yellow-500 hover:underline uppercase">Browse Matrix</Link>
                    </div>
                 )
              )}
           </div>
        </div>

        {/* Sidebar Stats */}
        <div className="lg:col-span-4 space-y-6">
           {/* Actions Required */}
           <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl">⚠️</div>
              <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-4">Actions Required</h3>
              <div className="space-y-3">
                 <div className="flex justify-between items-center p-3 bg-zinc-950 rounded-xl border-l-2 border-red-500">
                    <span className="text-xs font-bold text-white uppercase">Check Production Hub</span>
                    <button onClick={() => navigate('/production')} className="text-[9px] font-black text-red-500 uppercase hover:underline">View</button>
                 </div>
                 <div className="flex justify-between items-center p-3 bg-zinc-950 rounded-xl border-l-2 border-yellow-500">
                    <span className="text-xs font-bold text-white uppercase">Confirm Availability</span>
                    <button onClick={() => navigate('/shifts')} className="text-[9px] font-black text-yellow-500 uppercase hover:underline">Reply</button>
                 </div>
              </div>
           </div>

           {/* Financial Snapshot */}
           <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
              <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-4">Projected Wages</h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                 <div className="p-3 bg-zinc-950 rounded-xl">
                    <p className="text-[9px] text-zinc-500 font-black uppercase">Confirmed</p>
                    <p className="text-xl font-black text-white italic">£{earnings.toFixed(2)}</p>
                 </div>
                 <div className="p-3 bg-zinc-950 rounded-xl">
                    <p className="text-[9px] text-zinc-500 font-black uppercase">Pending</p>
                    <p className="text-xl font-black text-zinc-400 italic">£0.00</p>
                 </div>
              </div>
              <p className="text-[9px] text-zinc-600 mb-4 italic">*Estimates based on scheduled hours minus break times.</p>
              <Button fullWidth onClick={() => navigate('/hr')} className="text-[10px] uppercase font-black" variant="secondary">View Expenses & Payslips</Button>
           </div>

           {/* Quick Links */}
           <div className="grid grid-cols-2 gap-3">
              <button onClick={() => navigate('/hr')} className="bg-zinc-800 hover:bg-zinc-700 p-4 rounded-2xl text-left transition-colors">
                 <span className="text-xl mb-2 block">✈️</span>
                 <span className="text-[10px] font-black text-zinc-300 uppercase block">Book Holiday</span>
              </button>
              <button onClick={() => navigate('/hr')} className="bg-zinc-800 hover:bg-zinc-700 p-4 rounded-2xl text-left transition-colors">
                 <span className="text-xl mb-2 block">🧾</span>
                 <span className="text-[10px] font-black text-zinc-300 uppercase block">Add Expense</span>
              </button>
           </div>
        </div>
      </div>
    </div>
  );
};
