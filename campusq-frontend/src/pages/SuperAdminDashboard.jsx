import React, { useEffect, useMemo, useState } from 'react';
import DashboardShell from '../components/DashboardShell';
import ConfirmModal from '../components/ConfirmModal';
import ProfileSettingsPanel from '../components/ProfileSettingsPanel';
import { campusqApi } from '../api/apiClient';
import { useToast } from '../context/ToastContext';
import {
  BuildingIcon,
  ChartIcon,
  EditIcon,
  FileTextIcon,
  RefreshIcon,
  ShieldIcon,
  StoreIcon,
  UserIcon,
  UsersIcon,
} from '../components/Icons';

export default function SuperAdminDashboard() {
  const { showToast } = useToast();
  const [navTab, setNavTab] = useState('OVERVIEW');
  const [colleges, setColleges] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [confirmState, setConfirmState] = useState(null);

  const [collegeForm, setCollegeForm] = useState({
    id: null,
    collegeName: '',
    collegeCode: '',
    address: '',
    active: true,
  });

  const [adminForm, setAdminForm] = useState({
    id: null,
    fullName: '',
    email: '',
    password: '',
    collegeCode: '',
    active: true,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [colRes, admRes, analyticsRes, logsRes] = await Promise.allSettled([
        campusqApi.getAllColleges(),
        campusqApi.getAllCollegeAdmins(),
        campusqApi.getSuperAdminAnalytics(),
        campusqApi.getSuperAdminAuditLogs(),
      ]);

      const failures = [];

      if (colRes.status === 'fulfilled') {
        const colData = colRes.value || [];
        setColleges(colData);
        if (colData.length > 0 && !adminForm.collegeCode) {
          const firstActive = colData.find((c) => c.active) || colData[0];
          setAdminForm((prev) => ({ ...prev, collegeCode: firstActive.collegeCode }));
        }
      } else {
        failures.push(colRes.reason?.message || 'Colleges');
      }

      if (admRes.status === 'fulfilled') {
        setAdmins(admRes.value || []);
      } else {
        failures.push(admRes.reason?.message || 'College Admins');
      }

      if (analyticsRes.status === 'fulfilled') {
        setAnalytics(analyticsRes.value || null);
      } else {
        failures.push(analyticsRes.reason?.message || 'Analytics');
      }

      if (logsRes.status === 'fulfilled') {
        setAuditLogs(logsRes.value || []);
      } else {
        failures.push(logsRes.reason?.message || 'Audit Logs');
      }

      if (failures.length > 0) {
        showToast(`Some Super Admin data failed to load: ${failures[0]}`, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveCollege = async (e) => {
    e.preventDefault();
    try {
      if (collegeForm.id) {
        const updated = await campusqApi.updateCollege(collegeForm.id, {
          collegeName: collegeForm.collegeName,
          collegeCode: collegeForm.collegeCode,
          address: collegeForm.address,
          active: collegeForm.active,
        });
        showToast(`College "${updated.collegeName}" (${updated.collegeCode}) updated.`, 'success');
      } else {
        const created = await campusqApi.createCollege(collegeForm);
        showToast(`College "${created.collegeName}" (${created.collegeCode}) created.`, 'success');
      }
      setCollegeForm({ id: null, collegeName: '', collegeCode: '', address: '', active: true });
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveAdmin = async (e) => {
    e.preventDefault();
    try {
      if (adminForm.id) {
        const updated = await campusqApi.updateCollegeAdmin(adminForm.id, {
          fullName: adminForm.fullName,
          collegeCode: adminForm.collegeCode,
          newPassword: adminForm.password || null,
          active: adminForm.active,
        });
        showToast(`College Admin "${updated.fullName}" updated.`, 'success');
      } else {
        const created = await campusqApi.createCollegeAdmin({
          fullName: adminForm.fullName,
          email: adminForm.email,
          password: adminForm.password,
          collegeCode: adminForm.collegeCode,
        });
        showToast(
          `College Admin ${created.email} assigned to ${created.collegeName} (${created.collegeCode}).`,
          'success'
        );
      }
      setAdminForm((prev) => ({
        id: null,
        fullName: '',
        email: '',
        password: '',
        collegeCode: prev.collegeCode,
        active: true,
      }));
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeactivateAdmin = (adm) => {
    setConfirmState({
      title: 'Deactivate College Admin',
      message: `Deactivate "${adm.fullName}" (${adm.email})? They will no longer be able to sign in.`,
      confirmLabel: 'Deactivate Admin',
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await campusqApi.deactivateCollegeAdmin(adm.id);
          showToast(`Admin ${adm.email} deactivated.`, 'success');
          loadData();
        } catch (err) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  const filteredColleges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return colleges;
    return colleges.filter(
      (c) =>
        (c.collegeName || '').toLowerCase().includes(q) ||
        (c.collegeCode || '').toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q)
    );
  }, [colleges, searchQuery]);

  const filteredAdmins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return admins;
    return admins.filter(
      (a) =>
        (a.fullName || '').toLowerCase().includes(q) ||
        (a.email || '').toLowerCase().includes(q) ||
        (a.collegeCode || '').toLowerCase().includes(q)
    );
  }, [admins, searchQuery]);

  // Fallback to colleges list if analytics hasn't loaded so campus table always displays
  const overviewCollegeRows = useMemo(() => {
    const statsByCode = new Map(
      (analytics?.collegeStats || []).map((s) => [s.collegeCode, s])
    );
    const adminsByCode = new Map();
    for (const a of admins) {
      if (!adminsByCode.has(a.collegeCode)) adminsByCode.set(a.collegeCode, []);
      adminsByCode.get(a.collegeCode).push(a);
    }

    const baseList =
      analytics?.collegeStats?.length > 0
        ? analytics.collegeStats
        : colleges.map((c) => ({
            collegeId: c.id,
            collegeCode: c.collegeCode,
            collegeName: c.collegeName,
            active: c.active,
            vendorsCount: 0,
            usersCount: 0,
            ordersCount: 0,
            revenue: 0,
          }));

    const q = searchQuery.trim().toLowerCase();
    return baseList
      .map((row) => ({
        ...row,
        ...(statsByCode.get(row.collegeCode) || {}),
        admins: adminsByCode.get(row.collegeCode) || [],
      }))
      .filter(
        (r) =>
          !q ||
          (r.collegeName || '').toLowerCase().includes(q) ||
          (r.collegeCode || '').toLowerCase().includes(q)
      );
  }, [analytics, colleges, admins, searchQuery]);

  const navItems = [
    { key: 'OVERVIEW', icon: <ChartIcon size={17} />, label: 'Platform Overview' },
    { key: 'MANAGE', icon: <BuildingIcon size={17} />, label: 'Colleges & Admins', badge: colleges.length },
    { key: 'AUDIT', icon: <FileTextIcon size={17} />, label: 'Audit Logs', badge: auditLogs.length },
    { key: 'PROFILE', icon: <UserIcon size={17} />, label: 'Profile & Security' },
  ];

  return (
    <DashboardShell
      navItems={navItems}
      activeKey={navTab}
      onSelectNav={setNavTab}
      greeting="Super Admin Console"
      subtitle="Manage campuses, College Admins, platform analytics, and audit logs."
      roleLabel="Role: Super Admin"
      globalSearchProps={{
        placeholder: 'Search colleges or admins...',
        value: searchQuery,
        onChange: setSearchQuery,
      }}
      extraHeaderSlot={
        <button type="button" className="btn btn-outline btn-sm" onClick={loadData}>
          <RefreshIcon size={14} />
          <span>Refresh</span>
        </button>
      }
    >
      {navTab === 'OVERVIEW' && (
        <>
          <div className="kpi-grid-4" style={{ marginBottom: 18 }}>
            <div className="kpi-card">
              <span className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                <BuildingIcon size={19} />
              </span>
              <div>
                <div className="kpi-label">Colleges</div>
                <div className="kpi-value">
                  {analytics?.activeColleges ?? colleges.filter((c) => c.active).length} /{' '}
                  {analytics?.totalColleges ?? colleges.length}
                </div>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
                <ShieldIcon size={19} />
              </span>
              <div>
                <div className="kpi-label">College Admins</div>
                <div className="kpi-value">{analytics?.totalCollegeAdmins ?? admins.length}</div>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}>
                <StoreIcon size={19} />
              </span>
              <div>
                <div className="kpi-label">Total Vendors</div>
                <div className="kpi-value">{analytics?.totalVendors ?? 0}</div>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
                <UsersIcon size={19} />
              </span>
              <div>
                <div className="kpi-label">Students &amp; Staff</div>
                <div className="kpi-value">{analytics?.totalStudentsAndStaff ?? 0}</div>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                <ChartIcon size={19} />
              </span>
              <div>
                <div className="kpi-label">Platform Orders</div>
                <div className="kpi-value">{analytics?.totalOrders ?? 0}</div>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
                ₹
              </span>
              <div>
                <div className="kpi-label">Gross Order Volume</div>
                <div className="kpi-value">₹{Number(analytics?.totalRevenue || 0).toFixed(0)}</div>
              </div>
            </div>
          </div>

          <section className="card" style={{ marginBottom: 18 }}>
            <div className="row-between" style={{ marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Campus Performance Breakdown ({overviewCollegeRows.length})</h3>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setNavTab('MANAGE')}
              >
                Manage Colleges &amp; Admins
              </button>
            </div>
            {loading ? (
              <div className="skeleton-line" style={{ width: '100%', height: 120 }} />
            ) : overviewCollegeRows.length === 0 ? (
              <div className="empty-state">No colleges found yet.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>College</th>
                      <th>Assigned Admin(s)</th>
                      <th>Status</th>
                      <th>Vendors</th>
                      <th>Students / Staff</th>
                      <th>Orders</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overviewCollegeRows.map((c) => (
                      <tr key={c.collegeId || c.collegeCode}>
                        <td>
                          <span className="badge badge-primary">{c.collegeCode}</span>
                        </td>
                        <td style={{ fontWeight: 600 }}>{c.collegeName}</td>
                        <td>
                          {c.admins.length === 0 ? (
                            <span className="muted">Unassigned</span>
                          ) : (
                            c.admins.map((a) => a.fullName).join(', ')
                          )}
                        </td>
                        <td>
                          <span className={`badge ${c.active ? 'badge-success' : 'badge-muted'}`}>
                            {c.active ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </td>
                        <td>{c.vendorsCount ?? 0}</td>
                        <td>{c.usersCount ?? 0}</td>
                        <td>{c.ordersCount ?? 0}</td>
                        <td style={{ fontWeight: 700, color: 'var(--success)' }}>
                          ₹{Number(c.revenue || 0).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {navTab === 'MANAGE' && (
        <>
          <div className="grid-2" style={{ marginBottom: 20 }}>
            <section className="card">
              <h3 style={{ marginTop: 0 }}>
                {collegeForm.id ? 'Edit College' : 'Register New College'}
              </h3>
              <form onSubmit={handleSaveCollege}>
                <div className="form-group">
                  <label>College Name</label>
                  <input
                    className="input"
                    placeholder="BMS Institute of Technology"
                    value={collegeForm.collegeName}
                    onChange={(e) => setCollegeForm({ ...collegeForm, collegeName: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Unique College Code</label>
                  <input
                    className="input"
                    placeholder="BMSIT"
                    value={collegeForm.collegeCode}
                    onChange={(e) =>
                      setCollegeForm({ ...collegeForm, collegeCode: e.target.value.toUpperCase() })
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Address / Location</label>
                  <input
                    className="input"
                    placeholder="Yelahanka, Bengaluru, Karnataka"
                    value={collegeForm.address}
                    onChange={(e) => setCollegeForm({ ...collegeForm, address: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="row-gap" style={{ cursor: 'pointer', fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={collegeForm.active}
                      onChange={(e) => setCollegeForm({ ...collegeForm, active: e.target.checked })}
                    />
                    College is Active
                  </label>
                </div>
                <div className="row-gap">
                  <button type="submit" className="btn btn-primary">
                    {collegeForm.id ? 'Update College' : 'Create College'}
                  </button>
                  {collegeForm.id && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() =>
                        setCollegeForm({
                          id: null,
                          collegeName: '',
                          collegeCode: '',
                          address: '',
                          active: true,
                        })
                      }
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="card">
              <h3 style={{ marginTop: 0 }}>
                {adminForm.id ? 'Edit College Admin' : 'Create College Admin'}
              </h3>
              <form onSubmit={handleSaveAdmin}>
                <div className="form-group">
                  <label>Admin Full Name</label>
                  <input
                    className="input"
                    placeholder="Dr. Rajesh Verma"
                    value={adminForm.fullName}
                    onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Admin Email</label>
                  <input
                    type="email"
                    className="input"
                    placeholder="admin@mvit.edu"
                    value={adminForm.email}
                    disabled={Boolean(adminForm.id)}
                    onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                    required={!adminForm.id}
                  />
                </div>
                <div className="form-group">
                  <label>
                    {adminForm.id
                      ? 'New Password (leave blank to keep current)'
                      : 'Password (min 8 chars)'}
                  </label>
                  <input
                    type="password"
                    className="input"
                    minLength={8}
                    value={adminForm.password}
                    onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                    required={!adminForm.id}
                  />
                </div>
                <div className="form-group">
                  <label>Assign to College</label>
                  <select
                    className="select"
                    value={adminForm.collegeCode}
                    onChange={(e) => setAdminForm({ ...adminForm, collegeCode: e.target.value })}
                    required
                  >
                    {colleges.map((c) => (
                      <option key={c.id} value={c.collegeCode}>
                        {c.collegeName} ({c.collegeCode})
                      </option>
                    ))}
                  </select>
                </div>
                {adminForm.id && (
                  <div className="form-group">
                    <label className="row-gap" style={{ cursor: 'pointer', fontSize: '0.88rem' }}>
                      <input
                        type="checkbox"
                        checked={adminForm.active}
                        onChange={(e) => setAdminForm({ ...adminForm, active: e.target.checked })}
                      />
                      Admin Account Active
                    </label>
                  </div>
                )}
                <div className="row-gap">
                  <button type="submit" className="btn btn-primary">
                    {adminForm.id ? 'Update Admin' : 'Create College Admin'}
                  </button>
                  {adminForm.id && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() =>
                        setAdminForm((prev) => ({
                          id: null,
                          fullName: '',
                          email: '',
                          password: '',
                          collegeCode: prev.collegeCode,
                          active: true,
                        }))
                      }
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </section>
          </div>

          <section className="card" style={{ marginBottom: 20 }}>
            <h3 style={{ marginTop: 0 }}>Registered Colleges ({filteredColleges.length})</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>College Name</th>
                    <th>Address</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredColleges.map((college) => (
                    <tr key={college.id}>
                      <td>
                        <span className="badge badge-primary">{college.collegeCode}</span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{college.collegeName}</td>
                      <td>{college.address}</td>
                      <td>
                        <span className={`badge ${college.active ? 'badge-success' : 'badge-muted'}`}>
                          {college.active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            setCollegeForm({
                              id: college.id,
                              collegeName: college.collegeName,
                              collegeCode: college.collegeCode,
                              address: college.address,
                              active: college.active,
                            })
                          }
                        >
                          <EditIcon size={13} />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h3 style={{ marginTop: 0 }}>College Admins ({filteredAdmins.length})</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>College</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAdmins.map((adm) => (
                    <tr key={adm.id}>
                      <td style={{ fontWeight: 600 }}>{adm.fullName}</td>
                      <td>{adm.email}</td>
                      <td>
                        <span className="badge badge-primary">{adm.collegeCode}</span>
                      </td>
                      <td>
                        <span className={`badge ${adm.active ? 'badge-success' : 'badge-danger'}`}>
                          {adm.active ? 'ACTIVE' : 'DISABLED'}
                        </span>
                      </td>
                      <td>
                        <div className="row-gap">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              setAdminForm({
                                id: adm.id,
                                fullName: adm.fullName,
                                email: adm.email,
                                password: '',
                                collegeCode: adm.collegeCode,
                                active: adm.active,
                              })
                            }
                          >
                            <EditIcon size={13} />
                            <span>Edit</span>
                          </button>
                          {adm.active && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeactivateAdmin(adm)}
                            >
                              Disable
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {navTab === 'AUDIT' && (
        <section className="card">
          <h3 style={{ marginTop: 0 }}>Platform Audit Logs ({auditLogs.length})</h3>
          {auditLogs.length === 0 ? (
            <div className="empty-state">No administrative actions recorded yet.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Target</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="muted" style={{ fontSize: '0.8rem' }}>
                        {log.createdAt ? new Date(log.createdAt).toLocaleString() : ''}
                      </td>
                      <td>{log.actorEmail}</td>
                      <td>
                        <span className="badge badge-info">{log.action}</span>
                      </td>
                      <td>
                        {log.targetType} #{log.targetId}
                      </td>
                      <td>{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {navTab === 'PROFILE' && <ProfileSettingsPanel />}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        onConfirm={confirmState?.onConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </DashboardShell>
  );
}
