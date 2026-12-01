import React, { useEffect, useState } from 'react';
import { campusqApi } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ShieldIcon, UserIcon } from './Icons';

export default function ProfileSettingsPanel() {
  const { user, updateUserSession } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    campusqApi
      .getProfile()
      .then((data) => {
        setProfile(data);
        setFullName(data.fullName || '');
      })
      .catch(() => {
        // Fallback to session user if offline
      });
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setSavingProfile(true);
    try {
      const updated = await campusqApi.updateProfile({ fullName: fullName.trim() });
      setProfile(updated);
      updateUserSession({ fullName: updated.fullName });
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPw(true);
    try {
      const res = await campusqApi.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast(res?.message || 'Password changed successfully.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to change password.', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="grid-2">
      <section className="card">
        <div className="section-title-row">
          <UserIcon size={18} />
          <h3>Account Profile</h3>
        </div>

        <form onSubmit={handleSaveProfile}>
          <div className="form-group">
            <label htmlFor="profile-fullname">Full Name</label>
            <input
              id="profile-fullname"
              className="input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <input className="input" value={profile?.email || user?.email || ''} disabled />
          </div>

          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label>Role</label>
              <input className="input" value={profile?.role || user?.role || ''} disabled />
            </div>
            <div className="form-group">
              <label>College</label>
              <input
                className="input"
                value={
                  profile?.collegeCode || user?.collegeCode
                    ? `${profile?.collegeName || user?.collegeName || ''} (${profile?.collegeCode || user?.collegeCode})`
                    : 'Platform Wide'
                }
                disabled
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={savingProfile}>
            {savingProfile ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>
      </section>

      <section className="card">
        <div className="section-title-row">
          <ShieldIcon size={18} />
          <h3>Security &amp; Password</h3>
        </div>
        <p className="muted" style={{ marginTop: 0 }}>
          Use at least 8 characters to keep your CampusQ account secure.
        </p>

        <form onSubmit={handleChangePassword}>
          <div className="form-group">
            <label htmlFor="pw-current">Current Password</label>
            <input
              id="pw-current"
              type="password"
              className="input"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="pw-new">New Password</label>
            <input
              id="pw-new"
              type="password"
              className="input"
              minLength={8}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="pw-confirm">Confirm New Password</label>
            <input
              id="pw-confirm"
              type="password"
              className="input"
              minLength={8}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              required
            />
          </div>

          <button type="submit" className="btn btn-outline" disabled={savingPw}>
            {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </section>
    </div>
  );
}
