import React, { useState, useEffect } from 'react';
import { User, UserRole } from './types';
import { apiRequest, setAuthToken, clearAuthToken, getAuthToken } from './api';
import { Navigation } from './components/Navigation';
import { DashboardView } from './components/DashboardView';
import { CustomerView } from './components/CustomerView';
import { ProductView } from './components/ProductView';
import { ChallanView } from './components/ChallanView';
import { Boxes, ShieldCheck, Building2, PackageCheck, Calculator, KeyRound } from 'lucide-react';

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [loading, setLoading] = useState<boolean>(true);

  // Login form state
  const [email, setEmail] = useState<string>('admin@erp.com');
  const [password, setPassword] = useState<string>('password123');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState<boolean>(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const res = await apiRequest<{ user: User }>('/auth/me');
      setUser(res.user);
    } catch (err) {
      clearAuthToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);

    try {
      const res = await apiRequest<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      setAuthToken(res.token);
      setUser(res.user);
      setActiveTab('dashboard');
    } catch (err: any) {
      setLoginError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handlePresetLogin = (presetEmail: string) => {
    setEmail(presetEmail);
    setPassword('password123');
  };

  const handleLogout = () => {
    clearAuthToken();
    setUser(null);
  };

  // Instant Role Switcher for local testing
  const handleSwitchRole = async (targetRole: UserRole) => {
    const roleEmailMap: Record<UserRole, string> = {
      ADMIN: 'admin@erp.com',
      SALES: 'sales@erp.com',
      WAREHOUSE: 'warehouse@erp.com',
      ACCOUNTS: 'accounts@erp.com'
    };

    const targetEmail = roleEmailMap[targetRole];
    try {
      const res = await apiRequest<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail, password: 'password123' })
      });
      setAuthToken(res.token);
      setUser(res.user);
    } catch (err) {
      console.error('Role switch failed:', err);
    }
  };

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
        Loading Mini ERP + CRM Portal...
      </div>
    );
  }

  // Render Login Screen if not authenticated
  if (!user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
        <div className="glass-panel" style={{ width: '100%', maxWidth: '440px', padding: '2.5rem' }}>
          
          {/* Logo */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 20px rgba(59, 130, 246, 0.4)',
              marginBottom: '1rem'
            }}>
              <Boxes style={{ width: '32px', height: '32px', color: '#fff' }} />
            </div>
            <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>APEX ERP + CRM</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              Wholesale & Distribution Portal Login
            </p>
          </div>

          {loginError && (
            <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#fca5a5', padding: '0.75rem', borderRadius: '8px', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
              {loginError}
            </div>
          )}

          <form onSubmit={handleLoginSubmit}>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                className="form-control"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Password</label>
              <input
                type="password"
                className="form-control"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" disabled={loggingIn} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '0.8rem' }}>
              <KeyRound style={{ width: '18px', height: '18px' }} />
              {loggingIn ? 'Authenticating...' : 'Sign In to Portal'}
            </button>
          </form>

          {/* Quick Demo Test Accounts Presets */}
          <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem', textAlign: 'center' }}>
              1-Click Demo Accounts (All Roles)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <button onClick={() => handlePresetLogin('admin@erp.com')} className="btn btn-outline btn-sm" style={{ justifyContent: 'flex-start' }}>
                <ShieldCheck style={{ width: '14px', height: '14px', color: '#c084fc' }} /> Admin
              </button>
              <button onClick={() => handlePresetLogin('sales@erp.com')} className="btn btn-outline btn-sm" style={{ justifyContent: 'flex-start' }}>
                <Building2 style={{ width: '14px', height: '14px', color: '#60a5fa' }} /> Sales
              </button>
              <button onClick={() => handlePresetLogin('warehouse@erp.com')} className="btn btn-outline btn-sm" style={{ justifyContent: 'flex-start' }}>
                <PackageCheck style={{ width: '14px', height: '14px', color: '#fbbf24' }} /> Warehouse
              </button>
              <button onClick={() => handlePresetLogin('accounts@erp.com')} className="btn btn-outline btn-sm" style={{ justifyContent: 'flex-start' }}>
                <Calculator style={{ width: '14px', height: '14px', color: '#34d399' }} /> Accounts
              </button>
            </div>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navigation
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
        onSwitchRole={handleSwitchRole}
      />

      <main style={{ flex: 1, maxWidth: '1280px', width: '100%', margin: '0 auto', padding: '0 1.5rem 3rem 1.5rem' }}>
        {activeTab === 'dashboard' && <DashboardView user={user} setActiveTab={setActiveTab} />}
        {activeTab === 'customers' && <CustomerView currentUser={user} />}
        {activeTab === 'products' && <ProductView currentUser={user} />}
        {activeTab === 'challans' && <ChallanView currentUser={user} />}
      </main>

      <footer style={{ borderTop: '1px solid var(--border-color)', padding: '1.25rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        Mini ERP + CRM Operations Portal • Full Stack Wholesale Management Solution
      </footer>
    </div>
  );
};
