
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { User } from '../types';
import { db } from '../services/db';

export const Login: React.FC = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Email and password are required');
      return;
    }

    const lowerEmail = email.toLowerCase();
    
    // Get users from the robust DB service (which auto-seeds Super Users)
    const database = db.getUsers();
    const existingUser = database.find((u) => u.email.toLowerCase() === lowerEmail);

    if (isRegister) {
      if (existingUser) {
        setError('An account with this email already exists');
        return;
      }

      const newUser: User = {
        id: Math.random().toString(36).substr(2, 9),
        name: name || email.split('@')[0],
        email: lowerEmail,
        password: password, 
        role: 'crew',
        onboarded: false,
        testPassed: false,
        declarationsSigned: false,
        testHistory: [],
        failedAttempts: 0
      };

      db.saveUser(newUser);
      db.setCurrentUser(newUser);
      navigate('/onboarding');
      
    } else {
      // Sign In Logic
      if (!existingUser) {
         setError('User not found. Please register first.');
         return;
      }

      // Check Password
      if (existingUser.password !== password) {
        setError('Invalid email or password');
        return;
      }

      // Login Successful
      db.setCurrentUser(existingUser);
      
      // Safety redirect: If they haven't finished onboarding, send them there
      if (!existingUser.onboarded) {
        navigate('/onboarding');
      } else {
        navigate('/');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-zinc-800 via-zinc-950 to-zinc-950">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-2xl">
        <div className="text-center mb-10 select-none">
          <h1 className="text-5xl font-black text-white uppercase leading-[0.85] tracking-tighter mb-4">
            STAGE CREW<br/>SCOTLAND
          </h1>
          <div className="flex items-center justify-center gap-4 mb-4">
              <div className="h-1 w-12 bg-yellow-500"></div>
              <span className="text-zinc-500 font-black text-xs uppercase tracking-[0.3em]">CREW PORTAL</span>
              <div className="h-1 w-12 bg-yellow-500"></div>
          </div>
          <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-[0.2em]">
            EVENTS. CONCERTS. FESTIVALS.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-500 text-xs font-bold uppercase tracking-widest text-center animate-in fade-in slide-in-from-top-2">
            {error}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          {isRegister && (
            <div className="animate-in fade-in slide-in-from-top-2">
              <label className="block text-[10px] font-black uppercase text-zinc-500 tracking-widest mb-1.5">Full Name</label>
              <input
                type="text"
                required={isRegister}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-yellow-500/50 transition-all placeholder:text-zinc-600 font-medium"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}
          <div>
            <label className="block text-[10px] font-black uppercase text-zinc-500 tracking-widest mb-1.5">Email Address</label>
            <input
              type="email"
              required
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-yellow-500/50 transition-all placeholder:text-zinc-600 font-medium"
              placeholder="name@agency.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase text-zinc-500 tracking-widest mb-1.5">Password</label>
            <input
              type="password"
              required
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-yellow-500/50 transition-all placeholder:text-zinc-600 font-medium"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button fullWidth variant="primary" type="submit" className="mt-2 font-black italic uppercase tracking-tight">
            {isRegister ? 'Register & Start' : 'Sign In'}
          </Button>
        </form>

        <div className="mt-6 flex flex-col gap-4 text-center">
          <button 
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
            }}
            className="text-zinc-500 hover:text-white transition-colors text-xs font-black uppercase tracking-widest"
          >
            {isRegister ? 'Already registered? Sign in' : 'New crew member? Register here'}
          </button>
        </div>

        <div className="mt-12 flex items-center justify-center gap-8 opacity-10 grayscale pointer-events-none">
          <div className="font-black text-sm text-white italic tracking-tighter">LIVE NATION</div>
          <div className="font-black text-sm text-white italic tracking-tighter">AEG PRESENTS</div>
        </div>
      </div>
    </div>
  );
};
