import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { campusqApi } from '../api/apiClient';
import { EyeIcon, ShieldIcon, UserIcon } from '../components/Icons';

export default function StudentRegisterPage() {
  const navigate = useNavigate();
  const [colleges, setColleges] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    collegeCode: '',
    role: 'STUDENT',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    campusqApi
      .getPublicColleges()
      .then((list) => {
        setColleges(list || []);
        if (list?.length > 0) {
          setForm((prev) => ({ ...prev, collegeCode: list[0].collegeCode }));
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await campusqApi.registerStudentOrStaff(form);
      setSuccess(`${form.role === 'STAFF' ? 'Staff' : 'Student'} account created! Redirecting to login...`);
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-bg">
      <div className="auth-card-glass" style={{ maxWidth: 480 }}>
        <div className="row-between" style={{ marginBottom: 8 }}>
          <Link to="/" className="row-gap" style={{ gap: 8, textDecoration: 'none', color: 'var(--text)' }}>
            <span className="brand-badge" style={{ width: 28, height: 28, fontSize: '0.85rem' }}>Q</span>
            <strong>CampusQ</strong>
          </Link>
          <Link to="/login" className="admin-subtle-link">
            Sign in
          </Link>
        </div>

        <h1 style={{ margin: '6px 0 4px', fontSize: '1.45rem' }}>Student / Staff Registration</h1>
        <p className="muted" style={{ margin: '0 0 18px' }}>
          Select your role and college to start pre-ordering across campus
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="role-selector">
            <button
              type="button"
              className={`role-option ${form.role === 'STUDENT' ? 'active' : ''}`}
              onClick={() => setForm({ ...form, role: 'STUDENT' })}
            >
              <span className="role-option-title">
                <UserIcon size={15} /> Student
              </span>
              <span className="role-option-sub">Standard campus account</span>
            </button>
            <button
              type="button"
              className={`role-option ${form.role === 'STAFF' ? 'active' : ''}`}
              onClick={() => setForm({ ...form, role: 'STAFF' })}
            >
              <span className="role-option-title">
                <ShieldIcon size={15} /> Staff Member
              </span>
              <span className="role-option-sub">Verified by vendor on 1st order</span>
            </button>
          </div>

          <div className="form-group">
            <label htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              className="input"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Aarav Sharma"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              type="email"
              className="input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="aarav@mvit.edu"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-pass">Password (min 8 characters)</label>
            <div className="password-wrap">
              <input
                id="reg-pass"
                type={showPassword ? 'text' : 'password'}
                className="input"
                style={{ paddingRight: 38 }}
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                <EyeIcon size={17} off={showPassword} />
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-college">College</label>
            <select
              id="reg-college"
              className="select"
              value={form.collegeCode}
              onChange={(e) => setForm({ ...form, collegeCode: e.target.value })}
              required
            >
              {colleges.length === 0 && <option value="">Loading colleges...</option>}
              {colleges.map((c) => (
                <option key={c.id} value={c.collegeCode}>
                  {c.collegeName} ({c.collegeCode})
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Creating Account...' : `Register as ${form.role === 'STAFF' ? 'Staff' : 'Student'}`}
          </button>
        </form>

        <p className="muted" style={{ textAlign: 'center', marginTop: 16 }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
