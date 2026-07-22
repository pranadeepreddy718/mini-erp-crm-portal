import React, { useEffect, useState } from 'react';
import { Customer, Product, SalesChallan, User } from '../types';
import { apiRequest } from '../api';
import { Users, Boxes, AlertTriangle, FileText, IndianRupee, ArrowRight } from 'lucide-react';

interface DashboardViewProps {
  user: User;
  setActiveTab: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ user, setActiveTab }) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [challans, setChallans] = useState<SalesChallan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [custRes, prodRes, chalRes] = await Promise.all([
        apiRequest<{ customers: Customer[] }>('/customers?limit=100'),
        apiRequest<{ products: Product[] }>('/products?limit=100'),
        apiRequest<{ challans: SalesChallan[] }>('/challans?limit=100')
      ]);
      setCustomers(custRes.customers || []);
      setProducts(prodRes.products || []);
      setChallans(chalRes.challans || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const lowStockCount = products.filter(p => p.currentStock <= p.minStockAlert).length;
  const confirmedChallans = challans.filter(c => c.status === 'CONFIRMED');
  const totalRevenue = confirmedChallans.reduce((sum, c) => sum + c.totalAmount, 0);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
        Loading dashboard statistics...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Welcome Banner */}
      <div className="glass-panel" style={{ padding: '1.75rem', background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.9) 100%)' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
          Welcome back, {user.name} 👋
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Logged in as <strong style={{ color: 'var(--primary)' }}>{user.role}</strong>. Here is the operational summary of your wholesale ERP & CRM pipeline.
        </p>
      </div>

      {/* Overview Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
        
        {/* Card 1: Total Customers */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(59, 130, 246, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users style={{ width: '24px', height: '24px', color: '#60a5fa' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Customers</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f8fafc' }}>{customers.length}</div>
          </div>
        </div>

        {/* Card 2: Total Products */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(139, 92, 246, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Boxes style={{ width: '24px', height: '24px', color: '#c084fc' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Products</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f8fafc' }}>{products.length}</div>
          </div>
        </div>

        {/* Card 3: Low Stock Alerts */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', border: lowStockCount > 0 ? '1px solid rgba(239, 68, 68, 0.4)' : undefined }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertTriangle style={{ width: '24px', height: '24px', color: '#fca5a5' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Low Stock Alerts</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: lowStockCount > 0 ? '#f87171' : '#f8fafc' }}>{lowStockCount}</div>
          </div>
        </div>

        {/* Card 4: Confirmed Revenue */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <IndianRupee style={{ width: '24px', height: '24px', color: '#34d399' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Challan Revenue</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#34d399' }}>
              ₹{totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </div>
          </div>
        </div>

      </div>

      {/* Two Column Layout: Low Stock Warning & Recent Sales Challans */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        
        {/* Low Stock Items Attention Panel */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fca5a5' }}>
              <AlertTriangle style={{ width: '18px', height: '18px' }} />
              Low Stock Warnings
            </h3>
            <button onClick={() => setActiveTab('products')} className="btn btn-outline btn-sm">
              Manage Inventory <ArrowRight style={{ width: '14px', height: '14px' }} />
            </button>
          </div>

          {lowStockCount === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              All product stock levels are healthy!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {products.filter(p => p.currentStock <= p.minStockAlert).map(p => (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', background: 'rgba(239, 68, 68, 0.08)', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                  <div>
                    <div style={{ fontWeight: 600, color: '#f8fafc' }}>{p.name}</div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SKU: {p.sku} | Location: {p.location}</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="badge badge-stock-warning">Stock: {p.currentStock}</span>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>Min Alert: {p.minStockAlert}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Sales Challans Panel */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText style={{ width: '18px', height: '18px', color: '#60a5fa' }} />
              Recent Sales Challans
            </h3>
            <button onClick={() => setActiveTab('challans')} className="btn btn-outline btn-sm">
              View All Challans <ArrowRight style={{ width: '14px', height: '14px' }} />
            </button>
          </div>

          {challans.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No sales challans created yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {challans.slice(0, 4).map(c => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.5)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div>
                    <div style={{ fontWeight: 600, color: '#f8fafc' }}>{c.challanNumber}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{c.customerSnapshot?.businessName || c.customerSnapshot?.name}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: '#34d399', fontSize: '0.9rem' }}>₹{c.totalAmount.toLocaleString('en-IN')}</div>
                    <span className={`badge badge-${c.status.toLowerCase()}`}>{c.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
