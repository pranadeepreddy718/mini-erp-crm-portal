import React, { useState, useEffect } from 'react';
import { Customer, CustomerStatus, CustomerType, User } from '../types';
import { apiRequest } from '../api';
import { Plus, Search, Filter, Phone, Mail, Building, FileText, Calendar, Clock, Edit2, X, MessageSquarePlus } from 'lucide-react';

interface CustomerViewProps {
  currentUser: User;
}

export const CustomerView: React.FC<CustomerViewProps> = ({ currentUser }) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');

  // Modals
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);

  // Follow-up Note Form inside detail modal
  const [newNoteText, setNewNoteText] = useState<string>('');
  const [newNoteDate, setNewNoteDate] = useState<string>('');
  const [submittingNote, setSubmittingNote] = useState<boolean>(false);

  // New Customer Form State
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    businessName: '',
    gstNumber: '',
    customerType: 'WHOLESALE' as CustomerType,
    address: '',
    status: 'ACTIVE' as CustomerStatus,
    followUpDate: '',
    notes: ''
  });

  const canEdit = currentUser.role === 'ADMIN' || currentUser.role === 'SALES';

  useEffect(() => {
    fetchCustomers();
  }, [search, statusFilter, typeFilter]);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      if (search) queryParams.append('search', search);
      if (statusFilter) queryParams.append('status', statusFilter);
      if (typeFilter) queryParams.append('customerType', typeFilter);

      const res = await apiRequest<{ customers: Customer[] }>(`/customers?${queryParams.toString()}`);
      setCustomers(res.customers || []);
    } catch (err) {
      console.error('Error loading customers:', err);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setFormData({
      name: '',
      mobile: '',
      email: '',
      businessName: '',
      gstNumber: '',
      customerType: 'WHOLESALE',
      address: '',
      status: 'LEAD',
      followUpDate: '',
      notes: ''
    });
    setShowAddModal(true);
  };

  const openEditModal = (c: Customer) => {
    setEditCustomer(c);
    setFormData({
      name: c.name,
      mobile: c.mobile,
      email: c.email,
      businessName: c.businessName,
      gstNumber: c.gstNumber || '',
      customerType: c.customerType,
      address: c.address,
      status: c.status,
      followUpDate: c.followUpDate || '',
      notes: c.notes || ''
    });
  };

  const openDetailModal = async (customer: Customer) => {
    try {
      const res = await apiRequest<{ customer: Customer }>(`/customers/${customer.id}`);
      setDetailCustomer(res.customer);
      setNewNoteText('');
      setNewNoteDate(res.customer.followUpDate || '');
    } catch (err) {
      console.error('Error fetching detail:', err);
    }
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editCustomer) {
        await apiRequest(`/customers/${editCustomer.id}`, {
          method: 'PUT',
          body: JSON.stringify(formData)
        });
        setEditCustomer(null);
      } else {
        await apiRequest('/customers', {
          method: 'POST',
          body: JSON.stringify(formData)
        });
        setShowAddModal(false);
      }
      fetchCustomers();
    } catch (err: any) {
      alert(err.message || 'Failed to save customer');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailCustomer || !newNoteText.trim()) return;

    try {
      setSubmittingNote(true);
      await apiRequest(`/customers/${detailCustomer.id}/notes`, {
        method: 'POST',
        body: JSON.stringify({
          note: newNoteText,
          followUpDate: newNoteDate || undefined
        })
      });
      setNewNoteText('');
      // Refresh detail modal
      openDetailModal(detailCustomer);
      fetchCustomers();
    } catch (err: any) {
      alert(err.message || 'Failed to add follow-up note');
    } finally {
      setSubmittingNote(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Top Header & Actions */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem' }}>Customer CRM Management</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Manage Leads, Wholesale Clients, Distributors, and Follow-up Timeline.
          </p>
        </div>

        {canEdit && (
          <button onClick={openCreateModal} className="btn btn-primary">
            <Plus style={{ width: '18px', height: '18px' }} />
            Add Customer
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-panel" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        
        {/* Search */}
        <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
          <Search style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="form-control"
            placeholder="Search by name, email, mobile, business..."
            style={{ paddingLeft: '2.5rem', width: '100%' }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Status Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter style={{ width: '16px', height: '16px', color: 'var(--text-muted)' }} />
          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="LEAD">LEAD</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </div>

        {/* Customer Type Filter */}
        <select
          className="form-control"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">All Types</option>
          <option value="RETAIL">RETAIL</option>
          <option value="WHOLESALE">WHOLESALE</option>
          <option value="DISTRIBUTOR">DISTRIBUTOR</option>
        </select>
      </div>

      {/* Customers Table */}
      <div className="glass-panel" style={{ padding: '0.5rem' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading customer data...</div>
        ) : customers.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>No customers found matching criteria.</div>
        ) : (
          <div className="table-container">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Customer / Business</th>
                  <th>Contact Info</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Follow-up Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#f8fafc' }}>{c.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Building style={{ width: '12px', height: '12px' }} />
                        {c.businessName} {c.gstNumber ? `(GST: ${c.gstNumber})` : ''}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-primary)' }}>
                        <Phone style={{ width: '12px', height: '12px', color: 'var(--text-muted)' }} /> {c.mobile}
                      </div>
                      <div style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-secondary)' }}>
                        <Mail style={{ width: '12px', height: '12px', color: 'var(--text-muted)' }} /> {c.email}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-role" style={{ fontSize: '0.7rem' }}>{c.customerType}</span>
                    </td>
                    <td>
                      <span className={`badge badge-${c.status.toLowerCase()}`}>{c.status}</span>
                    </td>
                    <td>
                      {c.followUpDate ? (
                        <div style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--accent-amber)' }}>
                          <Calendar style={{ width: '12px', height: '12px' }} />
                          {c.followUpDate}
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>None set</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <button onClick={() => openDetailModal(c)} className="btn btn-outline btn-sm" title="View Detail & Notes">
                          <FileText style={{ width: '14px', height: '14px' }} />
                        </button>
                        {canEdit && (
                          <button onClick={() => openEditModal(c)} className="btn btn-secondary btn-sm" title="Edit Customer">
                            <Edit2 style={{ width: '14px', height: '14px' }} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Add or Edit Customer */}
      {(showAddModal || editCustomer) && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem' }}>{editCustomer ? 'Edit Customer' : 'Add New Customer'}</h3>
              <button onClick={() => { setShowAddModal(false); setEditCustomer(null); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)' }}>
                <X style={{ width: '20px', height: '20px' }} />
              </button>
            </div>
            <form onSubmit={handleSaveCustomer}>
              <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                
                <div className="form-group">
                  <label>Contact Name *</label>
                  <input type="text" className="form-control" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                </div>

                <div className="form-group">
                  <label>Business / Company Name *</label>
                  <input type="text" className="form-control" required value={formData.businessName} onChange={(e) => setFormData({ ...formData, businessName: e.target.value })} />
                </div>

                <div className="form-group">
                  <label>Mobile Number *</label>
                  <input type="text" className="form-control" required value={formData.mobile} onChange={(e) => setFormData({ ...formData, mobile: e.target.value })} />
                </div>

                <div className="form-group">
                  <label>Email Address *</label>
                  <input type="email" className="form-control" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                </div>

                <div className="form-group">
                  <label>GST Number (Optional)</label>
                  <input type="text" className="form-control" placeholder="e.g. 27AABCU9603R1ZM" value={formData.gstNumber} onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })} />
                </div>

                <div className="form-group">
                  <label>Customer Type *</label>
                  <select className="form-control" value={formData.customerType} onChange={(e) => setFormData({ ...formData, customerType: e.target.value as CustomerType })}>
                    <option value="RETAIL">RETAIL</option>
                    <option value="WHOLESALE">WHOLESALE</option>
                    <option value="DISTRIBUTOR">DISTRIBUTOR</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Status *</label>
                  <select className="form-control" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as CustomerStatus })}>
                    <option value="LEAD">LEAD</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Follow-up Date</label>
                  <input type="date" className="form-control" value={formData.followUpDate} onChange={(e) => setFormData({ ...formData, followUpDate: e.target.value })} />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Full Shipping / Billing Address *</label>
                  <textarea className="form-control" rows={2} required value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Initial Customer Notes</label>
                  <textarea className="form-control" rows={2} placeholder="Any specific requirements or background notes..." value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
                </div>

              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => { setShowAddModal(false); setEditCustomer(null); }} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-primary">Save Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Customer Detail & Follow-up Notes Timeline */}
      {detailCustomer && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '750px' }}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.3rem' }}>{detailCustomer.name}</h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{detailCustomer.businessName} • {detailCustomer.customerType}</div>
              </div>
              <button onClick={() => setDetailCustomer(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)' }}>
                <X style={{ width: '20px', height: '20px' }} />
              </button>
            </div>
            
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Customer Info Card */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', background: 'rgba(15, 23, 42, 0.5)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>CONTACT DETAILS</div>
                  <div style={{ fontSize: '0.875rem' }}>📞 {detailCustomer.mobile}</div>
                  <div style={{ fontSize: '0.875rem' }}>✉️ {detailCustomer.email}</div>
                  <div style={{ fontSize: '0.875rem' }}>🏢 GST: {detailCustomer.gstNumber || 'N/A'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>STATUS & ADDRESS</div>
                  <div><span className={`badge badge-${detailCustomer.status.toLowerCase()}`}>{detailCustomer.status}</span></div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>📍 {detailCustomer.address}</div>
                </div>
              </div>

              {/* Add Follow-up Note Form */}
              {canEdit && (
                <form onSubmit={handleAddNote} style={{ background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.2)', padding: '1rem', borderRadius: '10px' }}>
                  <h4 style={{ fontSize: '0.95rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#60a5fa' }}>
                    <MessageSquarePlus style={{ width: '16px', height: '16px' }} />
                    Add Follow-up Log / Note
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <textarea
                      className="form-control"
                      rows={2}
                      placeholder="Write customer conversation summary, inquiry notes, or follow-up status..."
                      required
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Set Next Follow-up Date:</span>
                        <input
                          type="date"
                          className="form-control"
                          style={{ padding: '0.3rem 0.5rem', fontSize: '0.8rem' }}
                          value={newNoteDate}
                          onChange={(e) => setNewNoteDate(e.target.value)}
                        />
                      </div>
                      <button type="submit" disabled={submittingNote} className="btn btn-primary btn-sm">
                        {submittingNote ? 'Saving...' : 'Add Note Entry'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Follow-up History Timeline */}
              <div>
                <h4 style={{ fontSize: '1rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Clock style={{ width: '16px', height: '16px', color: 'var(--accent-amber)' }} />
                  Follow-up Log Timeline ({detailCustomer.customerNotes?.length || 0})
                </h4>

                {!detailCustomer.customerNotes || detailCustomer.customerNotes.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontStyle: 'italic', padding: '1rem', textAlign: 'center' }}>
                    No follow-up notes recorded yet.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {detailCustomer.customerNotes.map((note) => (
                      <div key={note.id} style={{ background: 'rgba(15, 23, 42, 0.4)', borderLeft: '3px solid var(--primary)', padding: '0.85rem', borderRadius: '0 8px 8px 0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                          <span>Logged by: <strong>{note.createdBy?.name || 'Staff'}</strong></span>
                          <span>{new Date(note.createdAt).toLocaleString()}</span>
                        </div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                          {note.note}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

            <div className="modal-footer">
              <button onClick={() => setDetailCustomer(null)} className="btn btn-secondary">Close</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
