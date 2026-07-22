import React, { useState, useEffect } from 'react';
import { Product, StockLog, User } from '../types';
import { apiRequest } from '../api';
import { Plus, Search, Filter, AlertTriangle, Boxes, ArrowUpRight, ArrowDownLeft, History, Edit2, X, PackagePlus } from 'lucide-react';

interface ProductViewProps {
  currentUser: User;
}

export const ProductView: React.FC<ProductViewProps> = ({ currentUser }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [lowStockFilter, setLowStockFilter] = useState<boolean>(false);

  // Modals
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [adjustStockProduct, setAdjustStockProduct] = useState<Product | null>(null);
  const [showLogsModal, setShowLogsModal] = useState<boolean>(false);
  const [stockLogs, setStockLogs] = useState<StockLog[]>([]);

  // Manual Stock Adjustment Form State
  const [adjustQty, setAdjustQty] = useState<number>(10);
  const [movementType, setMovementType] = useState<'IN' | 'OUT'>('IN');
  const [adjustReason, setAdjustReason] = useState<string>('');
  const [submittingAdjust, setSubmittingAdjust] = useState<boolean>(false);

  // Product Form State
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: 'Electronics',
    unitPrice: 1000,
    currentStock: 50,
    minStockAlert: 10,
    location: 'Warehouse Rack A-01'
  });

  const canManageInventory = currentUser.role === 'ADMIN' || currentUser.role === 'WAREHOUSE';

  useEffect(() => {
    fetchProducts();
  }, [search, categoryFilter, lowStockFilter]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      if (search) queryParams.append('search', search);
      if (categoryFilter) queryParams.append('category', categoryFilter);
      if (lowStockFilter) queryParams.append('lowStockOnly', 'true');

      const res = await apiRequest<{ products: Product[] }>(`/products?${queryParams.toString()}`);
      setProducts(res.products || []);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setFormData({
      name: '',
      sku: `PRD-${Math.floor(100 + Math.random() * 900)}`,
      category: 'Electronics',
      unitPrice: 1500,
      currentStock: 50,
      minStockAlert: 10,
      location: 'Rack A-1'
    });
    setShowAddModal(true);
  };

  const openEditModal = (p: Product) => {
    setEditProduct(p);
    setFormData({
      name: p.name,
      sku: p.sku,
      category: p.category,
      unitPrice: p.unitPrice,
      currentStock: p.currentStock,
      minStockAlert: p.minStockAlert,
      location: p.location
    });
  };

  const openStockLogsModal = async (product?: Product) => {
    try {
      setShowLogsModal(true);
      const url = product ? `/products/stock-logs/all?productId=${product.id}` : '/products/stock-logs/all';
      const res = await apiRequest<{ logs: StockLog[] }>(url);
      setStockLogs(res.logs || []);
    } catch (err) {
      console.error('Error fetching stock logs:', err);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editProduct) {
        await apiRequest(`/products/${editProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify(formData)
        });
        setEditProduct(null);
      } else {
        await apiRequest('/products', {
          method: 'POST',
          body: JSON.stringify(formData)
        });
        setShowAddModal(false);
      }
      fetchProducts();
    } catch (err: any) {
      alert(err.message || 'Failed to save product');
    }
  };

  const handleAdjustStockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustStockProduct) return;

    try {
      setSubmittingAdjust(true);
      await apiRequest(`/products/${adjustStockProduct.id}/stock`, {
        method: 'POST',
        body: JSON.stringify({
          quantity: adjustQty,
          movementType,
          reason: adjustReason
        })
      });
      setAdjustStockProduct(null);
      setAdjustReason('');
      fetchProducts();
    } catch (err: any) {
      alert(err.message || 'Failed to adjust stock');
    } finally {
      setSubmittingAdjust(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Header & Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem' }}>Products & Inventory Tracking</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Real-time stock movement audit logs, location tracking, and low stock threshold alerts.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button onClick={() => openStockLogsModal()} className="btn btn-outline">
            <History style={{ width: '16px', height: '16px' }} />
            Audit Movement Logs
          </button>
          {canManageInventory && (
            <button onClick={openCreateModal} className="btn btn-primary">
              <Plus style={{ width: '18px', height: '18px' }} />
              Add Product
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-panel" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        
        {/* Search */}
        <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
          <Search style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="form-control"
            placeholder="Search product name, SKU code, location..."
            style={{ paddingLeft: '2.5rem', width: '100%' }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Category Filter */}
        <select
          className="form-control"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          <option value="Electronics">Electronics</option>
          <option value="Packaging">Packaging</option>
          <option value="Furniture">Furniture</option>
          <option value="Equipment">Equipment</option>
        </select>

        {/* Low Stock Toggle */}
        <button
          onClick={() => setLowStockFilter(!lowStockFilter)}
          className={`btn ${lowStockFilter ? 'btn-danger' : 'btn-outline'}`}
        >
          <AlertTriangle style={{ width: '16px', height: '16px' }} />
          Low Stock Only
        </button>
      </div>

      {/* Products Table */}
      <div className="glass-panel" style={{ padding: '0.5rem' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading catalog...</div>
        ) : products.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>No products found matching criteria.</div>
        ) : (
          <div className="table-container">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Product & SKU</th>
                  <th>Category</th>
                  <th>Unit Price (₹)</th>
                  <th>Current Stock</th>
                  <th>Min Alert</th>
                  <th>Location</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const isLow = p.currentStock <= p.minStockAlert;
                  return (
                    <tr key={p.id} style={{ background: isLow ? 'rgba(239, 68, 68, 0.04)' : undefined }}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <Boxes style={{ width: '14px', height: '14px', color: 'var(--primary)' }} />
                          {p.name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          SKU: <code style={{ color: '#c084fc' }}>{p.sku}</code>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-role" style={{ fontSize: '0.7rem' }}>{p.category}</span>
                      </td>
                      <td style={{ fontWeight: 600, color: '#34d399' }}>
                        ₹{p.unitPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td>
                        {isLow ? (
                          <span className="badge badge-stock-warning">
                            <AlertTriangle style={{ width: '12px', height: '12px' }} />
                            {p.currentStock} Units
                          </span>
                        ) : (
                          <span style={{ fontWeight: 700, color: '#f8fafc' }}>{p.currentStock} Units</span>
                        )}
                      </td>
                      <td>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{p.minStockAlert}</span>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>📍 {p.location}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                          {canManageInventory && (
                            <button
                              onClick={() => {
                                setAdjustStockProduct(p);
                                setAdjustQty(10);
                                setMovementType('IN');
                                setAdjustReason('Routine warehouse restock');
                              }}
                              className="btn btn-primary btn-sm"
                              title="Adjust Stock (IN/OUT)"
                            >
                              <PackagePlus style={{ width: '14px', height: '14px' }} />
                              Adjust
                            </button>
                          )}
                          <button onClick={() => openStockLogsModal(p)} className="btn btn-outline btn-sm" title="View Product Stock Log History">
                            <History style={{ width: '14px', height: '14px' }} />
                          </button>
                          {canManageInventory && (
                            <button onClick={() => openEditModal(p)} className="btn btn-secondary btn-sm" title="Edit Product Info">
                              <Edit2 style={{ width: '14px', height: '14px' }} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Add or Edit Product */}
      {(showAddModal || editProduct) && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem' }}>{editProduct ? 'Edit Product Details' : 'Add New Product'}</h3>
              <button onClick={() => { setShowAddModal(false); setEditProduct(null); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)' }}>
                <X style={{ width: '20px', height: '20px' }} />
              </button>
            </div>
            <form onSubmit={handleSaveProduct}>
              <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Product Name *</label>
                  <input type="text" className="form-control" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                </div>

                <div className="form-group">
                  <label>SKU / Barcode Code *</label>
                  <input type="text" className="form-control" required disabled={!!editProduct} value={formData.sku} onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })} />
                </div>

                <div className="form-group">
                  <label>Category *</label>
                  <input type="text" className="form-control" required value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} />
                </div>

                <div className="form-group">
                  <label>Unit Selling Price (₹) *</label>
                  <input type="number" step="0.01" className="form-control" required value={formData.unitPrice} onChange={(e) => setFormData({ ...formData, unitPrice: parseFloat(e.target.value) })} />
                </div>

                {!editProduct && (
                  <div className="form-group">
                    <label>Initial Opening Stock *</label>
                    <input type="number" className="form-control" required value={formData.currentStock} onChange={(e) => setFormData({ ...formData, currentStock: parseInt(e.target.value, 10) })} />
                  </div>
                )}

                <div className="form-group">
                  <label>Min Stock Alert Limit *</label>
                  <input type="number" className="form-control" required value={formData.minStockAlert} onChange={(e) => setFormData({ ...formData, minStockAlert: parseInt(e.target.value, 10) })} />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Warehouse Location / Rack *</label>
                  <input type="text" className="form-control" required value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} />
                </div>

              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => { setShowAddModal(false); setEditProduct(null); }} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-primary">Save Product</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Manual Stock Movement Adjustment */}
      {adjustStockProduct && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.1rem' }}>Adjust Stock Level</h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{adjustStockProduct.name} ({adjustStockProduct.sku})</div>
              </div>
              <button onClick={() => setAdjustStockProduct(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)' }}>
                <X style={{ width: '20px', height: '20px' }} />
              </button>
            </div>
            <form onSubmit={handleAdjustStockSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                
                <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '0.75rem 1rem', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Current Stock:</span>
                  <strong style={{ fontSize: '1.1rem', color: '#f8fafc' }}>{adjustStockProduct.currentStock} Units</strong>
                </div>

                <div className="form-group">
                  <label>Movement Type *</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => setMovementType('IN')}
                      className={`btn ${movementType === 'IN' ? 'btn-primary' : 'btn-outline'}`}
                      style={{ justifyContent: 'center' }}
                    >
                      <ArrowDownLeft style={{ width: '16px', height: '16px' }} />
                      Stock IN (+)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMovementType('OUT')}
                      className={`btn ${movementType === 'OUT' ? 'btn-danger' : 'btn-outline'}`}
                      style={{ justifyContent: 'center' }}
                    >
                      <ArrowUpRight style={{ width: '16px', height: '16px' }} />
                      Stock OUT (-)
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label>Quantity Changed *</label>
                  <input type="number" min="1" className="form-control" required value={adjustQty} onChange={(e) => setAdjustQty(parseInt(e.target.value, 10))} />
                </div>

                <div className="form-group">
                  <label>Reason / Audit Note *</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    required
                    placeholder="e.g., Restock delivery PO-9912, damaged goods disposal, audit variance correction..."
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                  />
                </div>

              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setAdjustStockProduct(null)} className="btn btn-outline">Cancel</button>
                <button type="submit" disabled={submittingAdjust} className="btn btn-primary">
                  {submittingAdjust ? 'Processing...' : 'Confirm Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Stock Audit Movement Log History */}
      {showLogsModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '800px' }}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <History style={{ width: '18px', height: '18px', color: 'var(--primary)' }} />
                  Stock Movement Audit Log History
                </h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Tracking all physical stock intakes, sales deductions, and adjustments.
                </div>
              </div>
              <button onClick={() => setShowLogsModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)' }}>
                <X style={{ width: '20px', height: '20px' }} />
              </button>
            </div>
            
            <div className="modal-body">
              {stockLogs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No stock movement entries recorded yet.</div>
              ) : (
                <div className="table-container">
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Date & Time</th>
                        <th>Product</th>
                        <th>Movement</th>
                        <th>Qty</th>
                        <th>Reason</th>
                        <th>Logged By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockLogs.map((log) => (
                        <tr key={log.id}>
                          <td style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                          <td>
                            <strong style={{ color: '#f8fafc' }}>{log.product?.name || 'Product'}</strong>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{log.product?.sku}</div>
                          </td>
                          <td>
                            {log.movementType === 'IN' ? (
                              <span className="badge badge-active"><ArrowDownLeft style={{ width: '12px', height: '12px' }} /> IN</span>
                            ) : (
                              <span className="badge badge-cancelled"><ArrowUpRight style={{ width: '12px', height: '12px' }} /> OUT</span>
                            )}
                          </td>
                          <td>
                            <strong style={{ color: log.movementType === 'IN' ? '#34d399' : '#f87171' }}>
                              {log.movementType === 'IN' ? `+${log.quantityChanged}` : `-${log.quantityChanged}`}
                            </strong>
                          </td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>{log.reason}</td>
                          <td style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            {log.createdBy?.name || 'Staff'} ({log.createdBy?.role})
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button onClick={() => setShowLogsModal(false)} className="btn btn-secondary">Close Audit Log</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
