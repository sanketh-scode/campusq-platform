import React from 'react';
import { AlertIcon, CloseIcon } from './Icons';

export default function ConfirmModal({
  open,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="modal-card" style={{ maxWidth: 440 }}>
        <div className="row-between" style={{ marginBottom: 10 }}>
          <div className="row-gap">
            <span className={`confirm-icon-pill confirm-${variant}`}>
              <AlertIcon size={18} />
            </span>
            <h3 id="confirm-title" style={{ margin: 0 }}>
              {title}
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={onCancel} aria-label="Close">
            <CloseIcon size={16} />
          </button>
        </div>

        <p className="muted" style={{ margin: '0 0 18px', lineHeight: 1.55 }}>
          {message}
        </p>

        <div className="row-gap" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-outline" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn btn-${variant === 'danger' ? 'danger' : 'primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
