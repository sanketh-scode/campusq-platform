import React, { useEffect, useState } from 'react';
import { campusqApi } from '../api/apiClient';
import { useToast } from '../context/ToastContext';
import { CloseIcon, StarIcon } from './Icons';

export function VendorReviewsModal({ vendor, onClose }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!vendor) return;
    setLoading(true);
    campusqApi
      .getVendorReviews(vendor.vendorId)
      .then((list) => setReviews(list || []))
      .catch(() => setReviews([]))
      .finally(() => setLoading(false));
  }, [vendor]);

  if (!vendor) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 560 }}>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0 }}>{vendor.shopName} — Reviews</h2>
            <p className="muted" style={{ margin: '2px 0 0' }}>
              {vendor.reviewCount > 0
                ? `${vendor.averageRating} out of 5 (${vendor.reviewCount} reviews)`
                : 'No ratings yet'}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <CloseIcon size={16} />
          </button>
        </div>

        {loading ? (
          <div className="skeleton-line" style={{ width: '100%', height: 90 }} />
        ) : reviews.length === 0 ? (
          <div className="empty-state">Be the first to review {vendor.shopName} after an order!</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {reviews.map((r) => (
              <div
                key={r.id}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-muted)',
                }}
              >
                <div className="row-between" style={{ marginBottom: 4 }}>
                  <strong style={{ fontSize: '0.9rem' }}>{r.studentName}</strong>
                  <span className="star-row">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <StarIcon key={idx} size={13} filled={idx < r.rating} />
                    ))}
                  </span>
                </div>
                {r.comment && <p style={{ margin: '0 0 6px', fontSize: '0.86rem' }}>{r.comment}</p>}
                {r.vendorReply && (
                  <div className="alert alert-success" style={{ padding: '6px 10px', marginBottom: 0, fontSize: '0.82rem' }}>
                    <strong>Shop Reply:</strong> {r.vendorReply}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function RateOrderModal({ order, onClose, onSubmitted }) {
  const { showToast } = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  if (!order) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await campusqApi.submitReview({
        orderId: order.orderId,
        rating,
        comment: comment.trim() || null,
      });
      showToast(`Thanks for rating ${order.vendorName}!`, 'success');
      onSubmitted();
      onClose();
    } catch (err) {
      showToast(err.message || 'Failed to submit review', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 460 }}>
        <div className="row-between" style={{ marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>Rate {order.vendorName}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <CloseIcon size={16} />
          </button>
        </div>
        <p className="muted" style={{ marginTop: 0 }}>
          Order #{order.orderId} • Token #{order.tokenNumber}
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Your Rating</label>
            <div className="row-gap" style={{ gap: 6 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className="icon-btn"
                  style={{
                    color: star <= rating ? '#f59e0b' : 'var(--text-muted)',
                    borderColor: star <= rating ? '#f59e0b' : 'var(--border)',
                  }}
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                >
                  <StarIcon size={18} filled={star <= rating} />
                </button>
              ))}
              <strong style={{ marginLeft: 6 }}>{rating} / 5</strong>
            </div>
          </div>

          <div className="form-group">
            <label>Feedback (Optional)</label>
            <textarea
              className="textarea"
              rows={3}
              placeholder="How was the food quality, printing, or pickup speed?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>

          <div className="row-gap" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
