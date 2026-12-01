import React from 'react';

const STATUS_CLASS = {
  PENDING: 'badge-warning',
  AWAITING_PAYMENT: 'badge-info',
  PREPARING: 'badge-info',
  READY: 'badge-primary',
  COMPLETED: 'badge-success',
  CANCELLED: 'badge-danger',
  APPROVED: 'badge-success',
  REJECTED: 'badge-danger',
  OPEN: 'badge-warning',
  RESOLVED: 'badge-success',
  DISMISSED: 'badge-muted',
};

const STATUS_LABEL = {
  PENDING: 'Pending Acceptance',
  AWAITING_PAYMENT: 'Order Accepted',
  PREPARING: 'Preparing',
  READY: 'Ready for Pickup',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export default function StatusBadge({ status }) {
  const cls = STATUS_CLASS[status] || 'badge-muted';
  const label = STATUS_LABEL[status] || String(status || '').replace(/_/g, ' ');
  return <span className={`badge ${cls}`}>{label}</span>;
}
