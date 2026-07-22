import React, { useState, useEffect } from 'react';
import { Customer, Product, SalesChallan, User } from '../types';
import { apiRequest } from '../api';
import { exportChallanPdf } from '../utils/pdfExport';
import { Plus, Search, Filter, FileText, Printer, CheckCircle, XCircle, Trash2, AlertTriangle, Eye, X } from 'lucide-react';

interface ChallanViewProps {
  currentUser: User;
}

interface LineItemDraft {
  productId: string;
  quantity: number;
}

export const ChallanView: React.FC<ChallanViewProps> = ({ currentUser }) => {
  const [challans, setChallans] = useState<SalesChallan[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [detailChallan, setDetailChallan] = useState<SalesChallan | null>(null);

  // New Challan Draft Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [lineItems, setLineItems] = useState<LineItemDraft[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [stockErrorDetails, setStockErrorDetails] = useState<string[]>([]);

  const canCreateChallan = currentUser.role === 'ADMIN' || currentUser.role === 'SALES';

  useEffect(() => {
    fetchChallans();
    fetchSupportData();
  }, [search, statusFilter]);

  const fetchChallans = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      if (search) queryParams.append('search', search);
      if (statusFilter) queryParams.append('status', statusFilter);

      const res = await apiRequest<{ challans: SalesChallan[] }>(`/challans?${queryParams.toString()}`);
      setChallans(res.challans || []);
    } catch (err) {
      console.error('Error fetching sales challans:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSupportData = async () => {
    try {
      const [cRes, pRes] = await Promise.all([
        apiRequest<{ customers: Customer[] }>('/customers?limit=100'),
        apiRequest<{ products: Product[] }>('/products?limit=100')
      ]);
      setCustomers(cRes.customers || []);
      setProducts(pRes.products || []);
    } catch (err) {
      console.error('Failed to load support data:', err);
    }
  };

  const openCreateModal = () => {
    setSelectedCustomerId(customers.length > 0 ? customers[0].id : '');
    setLineItems(products.length > 0 ? [{ productId: products[0].id, quantity: 1 }] : []);
    setErrorMessage(null);
    setStockErrorDetails([]);
    setShowCreateModal(true);
  };

  const addLineItem = () => {
    if (products.length === 0) return;
    setLineItems([...lineItems, { productId: products[0].id, quantity: 1 }]);
  };

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const updateLineItem = (index: number, field: keyof LineItemDraft, value: any) => {
    const updated = [...lineItems];
    updated[index] = { ...updated[index], [field]: value };
    setLineItems(updated);
  };

  const handleCreateSubmit = async (statusToSet: 'DRAFT' | 'CONFIRMED') => {
    setErrorMessage(null);
    setStockErrorDetails([]);

    if (!selectedCustomerId) {
      setErrorMessage('Please select a customer for the challan.');
      return;
    }

    if (lineItems.length === 0) {
      setErrorMessage('Please add at least one product item to the order.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        customerId: selectedCustomerId,
        items: lineItems,
        status: statusToSet
      };

      await apiRequest('/challans', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      setShowCreateModal(false);
      fetchChallans();
      fetchSupportData(); // Refresh stock levels
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to create sales challan');
      if (err.details && Array.isArray(err.details)) {
        setStockErrorDetails(err.details);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: 'CONFIRMED' | 'CANCELLED') => {
    if (!window.confirm(`Are you sure you want to update Challan status to ${newStatus}?`)) return;

    try {
      await apiRequest(`/challans/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus })
      });
      fetchChallans();
      fetchSupportData();
      if (detailChallan && detailChallan.id === id) {
        setDetailChallan(null);
      }
    } catch (err: any) {
      alert(err.message + (err.details ? '\n' + err.details.join('\n') : ''));
    }
  };

  // Compute live subtotal inside modal
  const computedTotal = lineItems.reduce((sum, item) => {
    const prod = products.find(p => p.id === item.productId);
    return sum + (prod ? prod.unitPrice * (item.quantity || 0) : 0);
  }, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem' }}>Sales Challans & Dispatch Operations</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Generate customer dispatches, automatically reduce stock upon confirmation, and print PDF invoices.
          </p>
        </div>

        {canCreateChallan && (
          <button onClick={openCreateModal} className="btn btn-primary">
            <Plus style={{ width: '18px', height: '18px' }} />
            Create Sales Challan
          </button>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="glass-panel" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
          <Search style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="form-control"
            placeholder="Search Challan No (e.g. SCH-2026-0001) or customer..."
            style={{ paddingLeft: '2.5rem', width: '100%' }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="form-control"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="DRAFT">DRAFT</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
      </div>

      {/* Challans Table */}
      <div className="glass-panel" style={{ padding: '0.5rem' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading sales challans...</div>
        ) : challans.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>No sales challans found.</div>
        ) : (
          <div className="table-container">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Challan No & Date</th>
                  <th>Customer / Business</th>
                  <th>Total Quantity</th>
                  <th>Total Amount (₹)</th>
                  <th>Status</th>
                  <th>Created By</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {challans.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <FileText style={{ width: '14px', height: '14px', color: 'var(--primary)' }} />
                        {c.challanNumber}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(c.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#f8fafc' }}>{c.customerSnapshot?.businessName || c.customerSnapshot?.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Attn: {c.customerSnapshot?.name} ({c.customerSnapshot?.mobile})</div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{c.totalQuantity} Units</td>
                    <td style={{ fontWeight: 700, color: '#34d399' }}>
                      ₹{c.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td>
                      <span className={`badge badge-${c.status.toLowerCase()}`}>{c.status}</span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {c.createdBy?.name || 'Staff'} ({c.createdBy?.role})
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                        <button onClick={() => setDetailChallan(c)} className="btn btn-outline btn-sm" title="View Detail">
                          <Eye style={{ width: '14px', height: '14px' }} />
                        </button>
                        <button onClick={() => exportChallanPdf(c)} className="btn btn-secondary btn-sm" title="Export PDF / Print Invoice">
                          <Printer style={{ width: '14px', height: '14px' }} />
                          PDF
                        </button>
                        {c.status === 'DRAFT' && (
                          <button onClick={() => handleUpdateStatus(c.id, 'CONFIRMED')} className="btn btn-primary btn-sm" title="Confirm Challan and Deduct Stock">
                            <CheckCircle style={{ width: '14px', height: '14px' }} />
                            Confirm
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

      {/* Modal: Create Sales Challan */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '850px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Plus style={{ width: '18px', height: '18px', color: 'var(--primary)' }} />
                Create New Sales Challan
              </h3>
              <button onClick={() => setShowCreateModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)' }}>
                <X style={{ width: '20px', height: '20px' }} />
              </button>
            </div>
            
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* Error Alert */}
              {errorMessage && (
                <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#fca5a5', padding: '0.85rem', borderRadius: '8px', fontSize: '0.875rem' }}>
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <AlertTriangle style={{ width: '16px', height: '16px' }} /> {errorMessage}
                  </div>
                  {stockErrorDetails.length > 0 && (
                    <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem' }}>
                      {stockErrorDetails.map((det, i) => (
                        <li key={i}>{det}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Customer Selector */}
              <div className="form-group">
                <label>Select Target Customer *</label>
                <select
                  className="form-control"
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                >
                  {customers.map((cust) => (
                    <option key={cust.id} value={cust.id}>
                      {cust.businessName} - {cust.name} ({cust.customerType}) - {cust.mobile}
                    </option>
                  ))}
                </select>
              </div>

              {/* Line Items Table */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <label style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Order Line Items</label>
                  <button type="button" onClick={addLineItem} className="btn btn-outline btn-sm">
                    <Plus style={{ width: '14px', height: '14px' }} /> Add Line Item
                  </button>
                </div>

                <div className="table-container">
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Available Stock</th>
                        <th>Unit Price</th>
                        <th style={{ width: '110px' }}>Quantity</th>
                        <th>Subtotal</th>
                        <th style={{ textAlign: 'center' }}>Remove</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lineItems.map((item, index) => {
                        const selProd = products.find(p => p.id === item.productId);
                        const isStockLow = selProd ? selProd.currentStock < (item.quantity || 1) : false;
                        const subtotal = selProd ? selProd.unitPrice * (item.quantity || 0) : 0;

                        return (
                          <tr key={index}>
                            <td>
                              <select
                                className="form-control"
                                style={{ padding: '0.35rem 0.5rem', fontSize: '0.8rem' }}
                                value={item.productId}
                                onChange={(e) => updateLineItem(index, 'productId', e.target.value)}
                              >
                                {products.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} (SKU: {p.sku}) - ₹{p.unitPrice}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              {selProd ? (
                                <span style={{ color: isStockLow ? '#f87171' : '#34d399', fontWeight: 600, fontSize: '0.8rem' }}>
                                  {selProd.currentStock} Units
                                </span>
                              ) : '-'}
                            </td>
                            <td style={{ fontSize: '0.85rem' }}>
                              ₹{selProd ? selProd.unitPrice.toLocaleString('en-IN') : 0}
                            </td>
                            <td>
                              <input
                                type="number"
                                min="1"
                                className="form-control"
                                style={{ padding: '0.35rem 0.5rem', fontSize: '0.8rem' }}
                                value={item.quantity}
                                onChange={(e) => updateLineItem(index, 'quantity', parseInt(e.target.value, 10) || 1)}
                              />
                            </td>
                            <td style={{ fontWeight: 700, color: '#34d399', fontSize: '0.85rem' }}>
                              ₹{subtotal.toLocaleString('en-IN')}
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <button type="button" onClick={() => removeLineItem(index)} className="btn btn-danger btn-sm" title="Remove row">
                                <Trash2 style={{ width: '14px', height: '14px' }} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Order Total Display */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', background: 'rgba(15, 23, 42, 0.6)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Estimated Order Total:</span>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#34d399' }}>
                    ₹{computedTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

            </div>

            <div className="modal-footer">
              <button onClick={() => setShowCreateModal(false)} className="btn btn-outline">Cancel</button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleCreateSubmit('DRAFT')}
                className="btn btn-secondary"
              >
                Save as DRAFT
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleCreateSubmit('CONFIRMED')}
                className="btn btn-primary"
              >
                {submitting ? 'Processing...' : 'Confirm & Deduct Stock'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: View Challan Detail */}
      {detailChallan && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '750px' }}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText style={{ width: '18px', height: '18px', color: 'var(--primary)' }} />
                  {detailChallan.challanNumber}
                </h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Created on {new Date(detailChallan.createdAt).toLocaleString()} by {detailChallan.createdBy?.name || 'Staff'}
                </div>
              </div>
              <button onClick={() => setDetailChallan(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)' }}>
                <X style={{ width: '20px', height: '20px' }} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* Customer Info Card */}
              <div style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>CUSTOMER SNAPSHOT</div>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: '#f8fafc' }}>{detailChallan.customerSnapshot?.businessName || detailChallan.customerSnapshot?.name}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Contact: {detailChallan.customerSnapshot?.name} | {detailChallan.customerSnapshot?.mobile}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Address: {detailChallan.customerSnapshot?.address}</div>
              </div>

              {/* Items Table */}
              <div className="table-container">
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th>Unit Price</th>
                      <th>Qty</th>
                      <th style={{ textAlign: 'right' }}>Total Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(detailChallan.itemsSnapshot || []).map((item, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 600, color: '#f8fafc' }}>{item.name}</td>
                        <td><code style={{ color: '#c084fc' }}>{item.sku}</code></td>
                        <td>₹{item.unitPrice.toLocaleString('en-IN')}</td>
                        <td><strong>{item.quantity}</strong></td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: '#34d399' }}>₹{item.total.toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Grand Total */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(15, 23, 42, 0.6)', padding: '1rem', borderRadius: '8px' }}>
                <span className={`badge badge-${detailChallan.status.toLowerCase()}`}>{detailChallan.status}</span>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Grand Total:</span>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#34d399' }}>₹{detailChallan.totalAmount.toLocaleString('en-IN')}</div>
                </div>
              </div>

            </div>

            <div className="modal-footer">
              <button onClick={() => exportChallanPdf(detailChallan)} className="btn btn-secondary">
                <Printer style={{ width: '16px', height: '16px' }} />
                Export PDF Invoice
              </button>
              {detailChallan.status === 'DRAFT' && (
                <button onClick={() => handleUpdateStatus(detailChallan.id, 'CONFIRMED')} className="btn btn-primary">
                  <CheckCircle style={{ width: '16px', height: '16px' }} />
                  Confirm Challan
                </button>
              )}
              {detailChallan.status === 'CONFIRMED' && (
                <button onClick={() => handleUpdateStatus(detailChallan.id, 'CANCELLED')} className="btn btn-danger">
                  <XCircle style={{ width: '16px', height: '16px' }} />
                  Cancel & Restore Stock
                </button>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
