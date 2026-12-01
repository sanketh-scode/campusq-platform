import React from 'react';
import { CloseIcon, DownloadIcon, MapPinIcon, PrinterIcon } from './Icons';

export default function InvoiceModal({ order, onClose }) {
  if (!order) return null;

  const invoiceNo = order.invoiceNumber || `INV-${order.orderId}`;
  const invoiceDate = order.invoicedAt || order.updatedAt || order.createdAt;
  const formattedDate = invoiceDate
    ? new Date(invoiceDate).toLocaleString()
    : order.tokenDate;

  const handleDownloadReceipt = () => {
    const lines = [
      'CAMPUSQ OFFICIAL RECEIPT',
      `Invoice: #${invoiceNo}`,
      `Order ID: #${order.orderId} | Token: #${order.tokenNumber}`,
      `Shop: ${order.vendorName}${order.vendorLocation ? ` (${order.vendorLocation})` : ''}`,
      order.collegeName ? `Campus: ${order.collegeName}` : '',
      `Customer: ${order.studentName}`,
      `Date: ${formattedDate}`,
      '----------------------------------------',
      ...(order.items || []).map(
        (item) =>
          `${item.productName} x ${item.quantity} @ Rs.${Number(item.unitPrice).toFixed(2)} = Rs.${Number(item.subtotal).toFixed(2)}`
      ),
      '----------------------------------------',
      `Payment: ${order.paymentMethod || 'Counter'} (${order.paymentStatus})`,
      `Total Paid: Rs.${Number(order.totalAmount).toFixed(2)}`,
      order.pickupCode ? `Pickup Code: ${order.pickupCode}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${invoiceNo}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-backdrop print-modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card printable-receipt" style={{ maxWidth: 560 }}>
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div>
            <div className="eyebrow-label">CAMPUSQ OFFICIAL RECEIPT</div>
            <h2 style={{ margin: '2px 0 0' }}>Invoice #{invoiceNo}</h2>
          </div>
          <button type="button" className="icon-btn no-print" onClick={onClose} aria-label="Close">
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="receipt-meta-box">
          <div className="row-between">
            <span>
              <strong>Shop:</strong> {order.vendorName}
            </span>
            <span className="badge badge-primary">Token #{order.tokenNumber}</span>
          </div>
          {order.vendorLocation && (
            <div className="muted row-gap" style={{ fontSize: '0.8rem', marginTop: 4, gap: 5 }}>
              <MapPinIcon size={13} />
              <span>
                {order.vendorLocation}
                {order.collegeName ? ` • ${order.collegeName}` : ''}
              </span>
            </div>
          )}
          <div className="row-between" style={{ marginTop: 8 }}>
            <span>
              <strong>Customer:</strong> {order.studentName}
            </span>
            <span className="muted" style={{ fontSize: '0.8rem' }}>
              {formattedDate}
            </span>
          </div>
        </div>

        <div className="table-wrap" style={{ marginBottom: 14 }}>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th style={{ textAlign: 'center' }}>Qty</th>
                <th style={{ textAlign: 'right' }}>Rate</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {(order.items || []).map((item, idx) => (
                <tr key={idx}>
                  <td>{item.productName}</td>
                  <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                  <td style={{ textAlign: 'right' }}>₹{Number(item.unitPrice).toFixed(2)}</td>
                  <td style={{ textAlign: 'right' }}>₹{Number(item.subtotal).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="receipt-total-bar">
          <span>
            Payment: {order.paymentMethod || 'Counter'} ({order.paymentStatus})
          </span>
          <span style={{ color: 'var(--primary)' }}>
            Total: ₹{Number(order.totalAmount).toFixed(2)}
          </span>
        </div>

        <div className="row-gap no-print" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-outline" onClick={handleDownloadReceipt}>
            <DownloadIcon size={15} />
            <span>Download Receipt</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <PrinterIcon size={15} />
            <span>Print / Save PDF</span>
          </button>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
