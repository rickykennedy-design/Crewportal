
import React, { useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Onboarding } from './pages/Onboarding';
import { Dashboard } from './pages/Dashboard';
import { Shifts } from './pages/Shifts';
import { SafetyTest } from './pages/SafetyTest';
import { Admin } from './pages/Admin';
import { HRPortal } from './pages/HRPortal';
import { ProductionHub } from './pages/ProductionHub';
import { db } from './services/db';

const ProtectedRoute: React.FC<{ children: React.ReactNode; requireOnboarding?: boolean; adminOnly?: boolean }> = ({ 
  children, 
  requireOnboarding = true,
  adminOnly = false
}) => {
  const user = db.getCurrentUser();
  if (!user) return <Navigate to="/login" replace />;
  
  // Admin check
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" replace />;

  // Force onboarding if not done
  if (requireOnboarding && !user.onboarded) return <Navigate to="/onboarding" replace />;

  // Force safety test check
  if (user.lastTestDate) {
    const lastDate = new Date(user.lastTestDate);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    // If test is expired AND they haven't passed the current cycle, send to test
    if (lastDate < thirtyDaysAgo && !user.testPassed) {
      return <Navigate to="/safety-test" replace />;
    }
  }

  return <Layout>{children}</Layout>;
};

const App: React.FC = () => {
  // DB auto-initializes on import
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/safety-test" element={<SafetyTest />} />
        
        <Route path="/" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />
        
        <Route path="/shifts" element={
          <ProtectedRoute>
            <Shifts />
          </ProtectedRoute>
        } />

        <Route path="/production" element={
          <ProtectedRoute>
            <ProductionHub />
          </ProtectedRoute>
        } />

        <Route path="/hr" element={
          <ProtectedRoute>
            <HRPortal />
          </ProtectedRoute>
        } />

        <Route path="/admin" element={
          <ProtectedRoute adminOnly>
            <Admin />
          </ProtectedRoute>
        } />

        {/* Redirect Profile to HR Portal */}
        <Route path="/profile" element={<Navigate to="/hr" replace />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
