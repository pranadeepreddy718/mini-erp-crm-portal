import { SalesChallan } from '../types';

export const exportChallanPdf = (challan: SalesChallan) => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to generate and print PDF invoices.');
    return;
  }

  const cust = challan.customerSnapshot;
  const items = challan.itemsSnapshot || [];

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Sales Challan - ${challan.challanNumber}</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            color: #1e293b;
            padding: 40px;
            margin: 0;
            background: #fff;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 3px solid #3b82f6;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          .company-title {
            font-size: 24px;
            font-weight: 800;
            color: #1e3a8a;
            margin: 0 0 5px 0;
          }
          .doc-type {
            font-size: 22px;
            font-weight: 700;
            color: #3b82f6;
            text-transform: uppercase;
            text-align: right;
          }
          .details-grid {
            display: flex;
            justify-content: space-between;
            margin-bottom: 30px;
          }
          .box {
            width: 48%;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 15px;
          }
          .box h4 {
            margin: 0 0 10px 0;
            color: #475569;
            font-size: 13px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          .table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
          }
          .table th {
            background: #f1f5f9;
            color: #334155;
            padding: 10px 12px;
            text-align: left;
            font-size: 12px;
            text-transform: uppercase;
            border-bottom: 2px solid #cbd5e1;
          }
          .table td {
            padding: 12px;
            border-bottom: 1px solid #e2e8f0;
            font-size: 14px;
          }
          .totals {
            width: 300px;
            margin-left: auto;
            background: #f8fafc;
            padding: 15px;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
          }
          .totals-row {
            display: flex;
            justify-content: space-between;
            padding: 5px 0;
            font-size: 14px;
          }
          .totals-row.grand {
            font-weight: 700;
            font-size: 16px;
            color: #1e3a8a;
            border-top: 2px solid #cbd5e1;
            padding-top: 10px;
            margin-top: 5px;
          }
          .status-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-weight: 700;
            font-size: 12px;
            text-transform: uppercase;
          }
          .status-CONFIRMED { background: #dcfce7; color: #15803d; }
          .status-DRAFT { background: #fef3c7; color: #b45309; }
          .footer {
            margin-top: 50px;
            border-top: 1px solid #e2e8f0;
            padding-top: 20px;
            display: flex;
            justify-content: space-between;
            font-size: 12px;
            color: #64748b;
          }
          .sig-box {
            text-align: center;
            width: 200px;
            border-top: 1px solid #94a3b8;
            padding-top: 8px;
            margin-top: 40px;
          }
          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="company-title">APEX WHOLESALE & DISTRIBUTION ERP</h1>
            <div style="font-size: 13px; color: #64748b;">Industrial Logistics Division • GSTIN: 27AABCU9603R1ZM</div>
          </div>
          <div>
            <div class="doc-type">SALES CHALLAN</div>
            <div style="text-align: right; margin-top: 5px;">
              <span class="status-badge status-${challan.status}">${challan.status}</span>
            </div>
          </div>
        </div>

        <div class="details-grid">
          <div class="box">
            <h4>Customer Details</h4>
            <div style="font-weight: 700; font-size: 16px;">${cust.businessName || cust.name}</div>
            <div>Attn: ${cust.name}</div>
            <div>Mobile: ${cust.mobile} | Email: ${cust.email}</div>
            <div>Type: ${cust.customerType} ${cust.gstNumber ? '| GST: ' + cust.gstNumber : ''}</div>
            <div style="margin-top: 6px; font-size: 13px; color: #475569;">Address: ${cust.address}</div>
          </div>
          <div class="box">
            <h4>Document Info</h4>
            <div><strong>Challan No:</strong> ${challan.challanNumber}</div>
            <div><strong>Date:</strong> ${new Date(challan.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
            <div><strong>Issued By:</strong> ${challan.createdBy?.name || 'Sales Desk'}</div>
            <div><strong>Role:</strong> ${challan.createdBy?.role || 'SALES'}</div>
          </div>
        </div>

        <table class="table">
          <thead>
            <tr>
              <th>#</th>
              <th>SKU / Product Name</th>
              <th style="text-align: right;">Unit Price (₹)</th>
              <th style="text-align: center;">Qty</th>
              <th style="text-align: right;">Total (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((item, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>
                  <strong>${item.name}</strong><br/>
                  <small style="color: #64748b;">SKU: ${item.sku}</small>
                </td>
                <td style="text-align: right;">₹${item.unitPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                <td style="text-align: center;">${item.quantity}</td>
                <td style="text-align: right;">₹${item.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="display: flex; justify-content: space-between; align-items: flex-end;">
          <div style="font-size: 12px; color: #64748b; max-width: 350px;">
            <strong>Terms & Conditions:</strong><br/>
            1. Received goods in good condition and correct count.<br/>
            2. Stock movement logged into central ERP system upon confirmation.
          </div>
          <div class="totals">
            <div class="totals-row">
              <span>Total Quantity:</span>
              <span><strong>${challan.totalQuantity} Units</strong></span>
            </div>
            <div class="totals-row grand">
              <span>Grand Total:</span>
              <span>₹${challan.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        <div class="footer">
          <div>Generated via Mini ERP + CRM Portal</div>
          <div class="sig-box">Authorized Signatory</div>
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
};
