import React from 'react';

// Deterministic 9x9 visual matrix derived from pickup code + orderId for counter verification
export default function PickupQrBadge({ code, orderId, tokenNumber }) {
  if (!code) return null;

  const seedStr = `${code}-${orderId || 0}-${tokenNumber || 0}`;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const cells = [];
  const size = 9;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c >= size - 3;
      const inBottomLeft = r >= size - 3 && c < 3;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const isBorder =
          r === 0 || c === 0 || r === size - 1 || c === size - 1 ||
          (r === 2 && c < 3) || (c === 2 && r < 3) ||
          (r === 2 && c >= size - 3) || (c === size - 3 && r < 3) ||
          (r === size - 3 && c < 3) || (c === 2 && r >= size - 3);
        const isCenter = (r === 1 && c === 1) || (r === 1 && c === size - 2) || (r === size - 2 && c === 1);
        cells.push(isBorder || isCenter);
      } else {
        const bit = ((hash >>> ((r * size + c) % 24)) ^ (r * 7 + c * 13)) & 1;
        cells.push(bit === 1);
      }
    }
  }

  return (
    <div className="pickup-qr-box">
      <svg width="56" height="56" viewBox="0 0 9 9" aria-label={`Pickup QR for ${code}`}>
        <rect width="9" height="9" fill="#ffffff" rx="0.6" />
        {cells.map((filled, idx) =>
          filled ? (
            <rect
              key={idx}
              x={idx % size}
              y={Math.floor(idx / size)}
              width="0.92"
              height="0.92"
              fill="#0f172a"
            />
          ) : null
        )}
      </svg>
      <div>
        <div className="pickup-qr-label">Pickup Pass Code</div>
        <div className="pickup-qr-code">{code}</div>
        <div className="muted" style={{ fontSize: '0.72rem' }}>
          Show at counter to verify collection
        </div>
      </div>
    </div>
  );
}
