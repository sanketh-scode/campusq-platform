import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import {
  ArrowRightIcon,
  BellIcon,
  BuildingIcon,
  CheckIcon,
  ClockIcon,
  MoonIcon,
  PrinterIcon,
  QrIcon,
  ShieldIcon,
  StoreIcon,
  SunIcon,
  UserIcon,
  UtensilsIcon,
} from '../components/Icons';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Browse Campus Shops',
    desc: 'Switch between your college canteen, xerox center, and stationery stores with live queue wait times.',
    icon: <StoreIcon size={20} />,
  },
  {
    step: '02',
    title: 'Pre-Order & Get Token',
    desc: 'Place your cart or PDF print job and receive an instant daily queue token with Staff priority support.',
    icon: <ClockIcon size={20} />,
  },
  {
    step: '03',
    title: 'Scan Shop QR or COD',
    desc: 'Once the vendor accepts and shares an estimated ready time, pay via UPI QR or Cash on Delivery.',
    icon: <QrIcon size={20} />,
  },
  {
    step: '04',
    title: 'Verify Pickup Pass',
    desc: 'Collect your order when READY using your 6-character pickup code and download an official invoice.',
    icon: <CheckIcon size={20} />,
  },
];

const ROLE_CARDS = [
  {
    title: 'Students & Staff',
    icon: <UserIcon size={20} />,
    points: [
      'Live token status & auto-refreshing queue ETAs',
      'Xerox PDF upload with paper, binding & finishing studio',
      'Favourites, quick reorder, ratings & downloadable receipts',
    ],
    ctaLabel: 'Create Student / Staff Account',
    ctaTo: '/register/student',
  },
  {
    title: 'Campus Vendors',
    icon: <UtensilsIcon size={20} />,
    points: [
      'Real-time order board with Staff verification & prep timers',
      'Bulk menu controls, low-stock alerts & quick-add templates',
      'Daily/weekly/monthly revenue analytics & pickup verification',
    ],
    ctaLabel: 'Register Your Shop',
    ctaTo: '/register/vendor',
  },
  {
    title: 'College & Super Admins',
    icon: <BuildingIcon size={20} />,
    points: [
      'College-isolated vendor approvals, oversight & CSV exports',
      'Student & staff directory controls and complaint resolution',
      'Multi-campus onboarding & immutable audit logs',
    ],
    ctaLabel: 'Admin Sign In',
    ctaTo: '/login',
  },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="row-gap" style={{ textDecoration: 'none', color: 'var(--text)' }}>
            <span className="brand-badge">Q</span>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.12rem', lineHeight: 1.1 }}>CampusQ</div>
              <div className="muted" style={{ fontSize: '0.72rem' }}>
                Campus Pre-Order &amp; Token OS
              </div>
            </div>
          </Link>

          <div className="row-gap">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title="Toggle light or dark mode"
            >
              {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
            </button>
            <Link to="/login" className="btn btn-outline btn-sm">
              Sign In
            </Link>
            <Link to="/register/student" className="btn btn-primary btn-sm">
              Get Started
              <ArrowRightIcon size={14} />
            </Link>
          </div>
        </div>
      </header>

      <section className="landing-hero">
        <div>
          <span className="role-pill">Multi-Campus Pre-Order &amp; Queue Platform</span>
          <h1>
            Skip Campus Queues. <span className="landing-hero-accent">Pick Up on Your Turn.</span>
          </h1>
          <p className="muted" style={{ fontSize: '1.04rem', maxWidth: 560, marginBottom: 22 }}>
            CampusQ connects college canteens, xerox &amp; printing centers, and stationery shops
            with students and staff—delivering live tokens, shop QR payments, pickup verification,
            and real-time vendor analytics.
          </p>

          <div className="row-gap" style={{ marginBottom: 22 }}>
            <Link to="/register/student" className="btn btn-primary">
              Start as Student / Staff
              <ArrowRightIcon size={16} />
            </Link>
            <Link to="/register/vendor" className="btn btn-outline">
              <StoreIcon size={16} />
              Onboard a Campus Shop
            </Link>
            <Link to="/login" className="btn btn-outline">
              Sign In
            </Link>
          </div>

          <div className="row-gap" style={{ gap: 18 }}>
            <span className="muted row-gap" style={{ gap: 6, fontSize: '0.82rem' }}>
              <ShieldIcon size={15} /> College-isolated access
            </span>
            <span className="muted row-gap" style={{ gap: 6, fontSize: '0.82rem' }}>
              <BellIcon size={15} /> Live order notifications
            </span>
            <span className="muted row-gap" style={{ gap: 6, fontSize: '0.82rem' }}>
              <PrinterIcon size={15} /> Integrated Xerox studio
            </span>
          </div>
        </div>

        <div className="landing-preview-card">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <div>
              <div className="eyebrow-label">LIVE TOKEN PREVIEW</div>
              <h3 style={{ margin: '2px 0 0' }}>Central Canteen • Block A</h3>
            </div>
            <span className="badge badge-success">OPEN</span>
          </div>

          <div className="card" style={{ marginBottom: 12, background: 'var(--primary-soft)', borderColor: 'var(--primary-border)' }}>
            <div className="row-between">
              <div className="row-gap">
                <div className="token-box" style={{ background: 'var(--surface)' }}>
                  <span className="token-label">Token</span>
                  <span className="token-num">#14</span>
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>Masala Dosa × 2, Cold Coffee</div>
                  <div className="muted" style={{ fontSize: '0.8rem' }}>
                    Est. ready in 10 mins • Staff Priority
                  </div>
                </div>
              </div>
              <span className="badge badge-primary">READY</span>
            </div>
          </div>

          <div className="stepper" style={{ marginBottom: 14 }}>
            <span className="step-item done">Accepted</span>
            <span className="step-item done">UPI Verified</span>
            <span className="step-item done">Preparing</span>
            <span className="step-item current">Ready for Pickup</span>
          </div>

          <div className="row-between" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <span className="muted" style={{ fontSize: '0.82rem' }}>Pickup Verification Code</span>
            <span className="pickup-qr-code" style={{ fontSize: '1rem' }}>CQ8K4M</span>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div style={{ marginBottom: 20 }}>
          <div className="eyebrow-label">HOW IT WORKS</div>
          <h2 style={{ margin: '4px 0 0' }}>From Pre-Order to Counter Pickup in 4 Steps</h2>
        </div>

        <div className="kpi-grid-4">
          {WORKFLOW_STEPS.map((w) => (
            <div key={w.step} className="card">
              <div className="row-between" style={{ marginBottom: 10 }}>
                <span className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                  {w.icon}
                </span>
                <span className="badge badge-muted">{w.step}</span>
              </div>
              <h3 style={{ margin: '0 0 6px', fontSize: '1rem' }}>{w.title}</h3>
              <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
                {w.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section">
        <div style={{ marginBottom: 20 }}>
          <div className="eyebrow-label">BUILT FOR EVERY CAMPUS ROLE</div>
          <h2 style={{ margin: '4px 0 0' }}>One Platform Across Your Entire Campus</h2>
        </div>

        <div className="grid-3">
          {ROLE_CARDS.map((card) => (
            <div key={card.title} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <div className="row-gap" style={{ marginBottom: 12 }}>
                  <span className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                    {card.icon}
                  </span>
                  <h3 style={{ margin: 0 }}>{card.title}</h3>
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-muted)', fontSize: '0.86rem', display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {card.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
              <Link to={card.ctaTo} className="btn btn-outline" style={{ width: '100%' }}>
                {card.ctaLabel}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="landing-footer">
        CampusQ Platform — Role-based campus pre-ordering, live token queues, and shop analytics.
      </footer>
    </div>
  );
}
