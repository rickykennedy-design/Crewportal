
import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const userStr = localStorage.getItem('crew_user');
  const user = userStr ? JSON.parse(userStr) : null;

  const handleLogout = () => {
    localStorage.removeItem('crew_user');
    navigate('/login');
  };

  if (!user && location.pathname !== '/login' && location.pathname !== '/register') {
    return <>{children}</>;
  }

  const navItems = [
    { label: 'Dashboard', path: '/', icon: '📊' },
    { label: 'Schedule & Matrix', path: '/shifts', icon: '📅' }, // Merged Find Shifts
    { label: 'HR Portal', path: '/hr', icon: '💼' }, // New (Expenses, Leave, Skills)
  ];

  if (user?.role === 'admin') {
    navItems.splice(2, 0, { label: 'Production Hub', path: '/production', icon: '📑' });
    navItems.push({ label: 'System Admin', path: '/admin', icon: '⚙️' });
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-zinc-950">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex w-64 bg-zinc-900 border-r border-zinc-800 flex-col p-6 sticky top-0 h-screen z-20">
        <div className="mb-12 select-none">
          <h1 className="text-3xl font-black text-white uppercase leading-[0.85] tracking-tighter">
            STAGE CREW<br/>SCOTLAND
          </h1>
          <div className="h-1 w-12 bg-white mt-4 mb-3"></div>
          <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.2em] leading-relaxed">
            EVENTS. CONCERTS.<br/>FESTIVALS.
          </p>
        </div>

        <nav className="flex-1 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 border border-transparent ${
                location.pathname === item.path 
                  ? 'bg-zinc-800 text-yellow-500 border-zinc-700 shadow-lg' 
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="font-bold text-xs uppercase tracking-wide">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="mt-auto pt-6 border-t border-zinc-800">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full text-zinc-400 hover:text-red-400 transition-colors"
          >
            <span>🚪</span>
            <span className="font-medium text-xs uppercase tracking-wide">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-800 flex justify-around p-3 z-50 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex flex-col items-center gap-1 ${
              location.pathname === item.path ? 'text-yellow-500' : 'text-zinc-500'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            <span className="text-[9px] uppercase font-bold tracking-tight">{item.label.split(' ')[0]}</span>
          </Link>
        ))}
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-24 md:pb-0 scroll-smooth">
        <header className="h-16 border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-40">
          <div className="md:hidden flex items-center gap-2">
             <h1 className="text-lg font-black tracking-tighter text-white uppercase leading-none">STAGE CREW <span className="text-yellow-500">SCOTLAND</span></h1>
          </div>
          <div className="hidden md:block">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
              Portal Workspace: <span className="text-white">Crew Portal v2.0</span>
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
               <p className="text-white text-xs font-bold uppercase tracking-tight">{user?.name}</p>
               <p className="text-zinc-500 text-[9px] font-mono uppercase">ID: {user?.id?.substring(0,6)}</p>
            </div>
            <div className={`h-2 w-2 rounded-full ${user?.testPassed ? 'bg-green-500' : 'bg-red-500'} animate-pulse shadow-[0_0_10px_currentColor]`}></div>
          </div>
        </header>

        <div className="p-4 md:p-8 max-w-[1600px] mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};
