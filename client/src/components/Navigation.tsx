import React from 'react';
import { User, UserRole } from '../types';
import { 
  Boxes, 
  Users, 
  FileText, 
  LayoutDashboard, 
  LogOut, 
  ShieldCheck, 
  Building2, 
  PackageCheck,
  Calculator
} from 'lucide-react';

interface NavigationProps {
  user: User;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  onSwitchRole: (role: UserRole) => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  user,
  activeTab,
  setActiveTab,
  onLogout,
  onSwitchRole
}) => {
  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'ADMIN':
        return <span className="badge badge-role"><ShieldCheck className="w-3 h-3" /> Admin</span>;
      case 'SALES':
        return <span className="badge badge-lead"><Building2 className="w-3 h-3" /> Sales</span>;
      case 'WAREHOUSE':
        return <span className="badge badge-draft"><PackageCheck className="w-3 h-3" /> Warehouse</span>;
      case 'ACCOUNTS':
        return <span className="badge badge-active"><Calculator className="w-3 h-3" /> Accounts</span>;
    }
  };

  return (
    <header className="glass-panel" style={{ borderRadius: 0, borderTop: 0, borderLeft: 0, borderRight: 0, marginBottom: '2rem' }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '1rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          
          {/* Logo & Portal Name */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)'
            }}>
              <Boxes style={{ width: '24px', height: '24px', color: '#fff' }} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.25rem', margin: 0, background: 'linear-gradient(to right, #f8fafc, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                APEX ERP + CRM
              </h1>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Wholesale & Distribution Portal
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`btn ${activeTab === 'dashboard' ? 'btn-primary' : 'btn-outline'}`}
            >
              <LayoutDashboard style={{ width: '16px', height: '16px' }} />
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('customers')}
              className={`btn ${activeTab === 'customers' ? 'btn-primary' : 'btn-outline'}`}
            >
              <Users style={{ width: '16px', height: '16px' }} />
              Customer CRM
            </button>
            <button
              onClick={() => setActiveTab('products')}
              className={`btn ${activeTab === 'products' ? 'btn-primary' : 'btn-outline'}`}
            >
              <Boxes style={{ width: '16px', height: '16px' }} />
              Inventory & Stock
            </button>
            <button
              onClick={() => setActiveTab('challans')}
              className={`btn ${activeTab === 'challans' ? 'btn-primary' : 'btn-outline'}`}
            >
              <FileText style={{ width: '16px', height: '16px' }} />
              Sales Challans
            </button>
          </nav>

          {/* Role Switcher & User Profile */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            
            {/* Quick 1-Click Role Switcher */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', background: 'rgba(15, 23, 42, 0.6)', padding: '0.25rem 0.5rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginRight: '0.25rem' }}>Switch Role:</span>
              <button 
                onClick={() => onSwitchRole('ADMIN')}
                className={`btn btn-sm ${user.role === 'ADMIN' ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '0.2rem 0.4rem', fontSize: '0.7rem' }}
                title="Switch to Admin"
              >
                Admin
              </button>
              <button 
                onClick={() => onSwitchRole('SALES')}
                className={`btn btn-sm ${user.role === 'SALES' ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '0.2rem 0.4rem', fontSize: '0.7rem' }}
                title="Switch to Sales"
              >
                Sales
              </button>
              <button 
                onClick={() => onSwitchRole('WAREHOUSE')}
                className={`btn btn-sm ${user.role === 'WAREHOUSE' ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '0.2rem 0.4rem', fontSize: '0.7rem' }}
                title="Switch to Warehouse"
              >
                Warehouse
              </button>
              <button 
                onClick={() => onSwitchRole('ACCOUNTS')}
                className={`btn btn-sm ${user.role === 'ACCOUNTS' ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '0.2rem 0.4rem', fontSize: '0.7rem' }}
                title="Switch to Accounts"
              >
                Accounts
              </button>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>{user.name}</div>
              <div>{getRoleBadge(user.role)}</div>
            </div>

            <button onClick={onLogout} className="btn btn-outline btn-sm" title="Log Out">
              <LogOut style={{ width: '14px', height: '14px' }} />
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
