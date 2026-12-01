import React, { useEffect, useMemo, useState } from 'react';
import DashboardShell from '../components/DashboardShell';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import ProfileSettingsPanel from '../components/ProfileSettingsPanel';
import { campusqApi } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  AlertIcon,
  ChartIcon,
  CheckIcon,
  ClockIcon,
  DownloadIcon,
  FileTextIcon,
  MessageIcon,
  RefreshIcon,
  StarIcon,
  StoreIcon,
  UserIcon,
  UsersIcon,
} from '../components/Icons';

export default function CollegeAdminDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState('OVERVIEW');
  const [overview, setOverview] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [complaintFilter, setComplaintFilter] = useState('ALL');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyForm, setReplyForm] = useState({ status: 'RESOLVED', adminReply: '' });
  const [confirmState, setConfirmState] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async (activeTab = tab) => {
    setLoading(true);
    try {
      if (activeTab === 'OVERVIEW') {
        const ov = await campusqApi.getAdminOverview();
        setOverview(ov);
      } else if (activeTab === 'COMPLAINTS') {
        const compData = await campusqApi.getAdminComplaints();
        setComplaints(compData || []);
      } else if (activeTab === 'USERS') {
        const userList = await campusqApi.getAdminUsers();
        setUsers(userList || []);
      } else if (activeTab === 'AUDIT') {
        const logs = await campusqApi.getAdminAuditLogs();
        setAuditLogs(logs || []);
      } else if (activeTab === 'PENDING' || activeTab === 'APPROVED' || activeTab === 'ALL') {
        let data;
        if (activeTab === 'PENDING') {
          data = await campusqApi.getAdminPendingVendors();
        } else if (activeTab === 'APPROVED') {
          data = await campusqApi.getAdminApprovedVendors();
        } else {
          data = await campusqApi.getAdminAllVendors();
        }
        setVendors(data || []);
      }
    } catch (err) {
      showToast(err.message || 'Failed to load data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(tab);
  }, [tab]);

  const handleVendorAction = (vendorId, action, shopName) => {
    if (action === 'delete') {
      setConfirmState({
        title: 'Reject & Disable Vendor',
        message: `Reject and deactivate "${shopName}"? Their vendor login will be disabled.`,
        confirmLabel: 'Disable Vendor',
        onConfirm: async () => {
          setConfirmState(null);
          try {
            await campusqApi.deactivateVendor(vendorId);
            showToast(`Vendor "${shopName}" rejected and deactivated.`, 'success');
            loadData(tab);
          } catch (err) {
            showToast(err.message, 'error');
          }
        },
      });
      return;
    }

    (async () => {
      try {
        const updated =
          action === 'approve'
            ? await campusqApi.approveVendor(vendorId)
            : await campusqApi.rejectVendor(vendorId);
        showToast(`Vendor "${updated.shopName}" marked as ${updated.approvalStatus}.`, 'success');
        loadData(tab);
      } catch (err) {
        showToast(err.message, 'error');
      }
    })();
  };

  const handleSaveComplaintReply = async (e) => {
    e.preventDefault();
    if (!replyTarget) return;
    try {
      await campusqApi.updateComplaint(replyTarget.id, replyForm);
      showToast(`Complaint #${replyTarget.id} updated to ${replyForm.status}.`, 'success');
      setReplyTarget(null);
      loadData('COMPLAINTS');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleUserStatus = (u) => {
    const nextActive = !u.active;
    setConfirmState({
      title: nextActive ? 'Enable Account' : 'Disable Account',
      message: `${nextActive ? 'Re-enable' : 'Disable'} ${u.fullName} (${u.email})?`,
      confirmLabel: nextActive ? 'Enable' : 'Disable',
      variant: nextActive ? 'primary' : 'danger',
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await campusqApi.updateAdminUserStatus(u.id, nextActive);
          showToast(`Account ${u.email} ${nextActive ? 'enabled' : 'disabled'}.`, 'success');
          loadData('USERS');
        } catch (err) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  const handleExportCsv = async () => {
    try {
      const csv = await campusqApi.exportAdminOrdersCsv();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `campusq-${user?.collegeCode || 'college'}-orders.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('College orders CSV exported.', 'success');
    } catch (err) {
      showToast(err.message || 'Export failed', 'error');
    }
  };

  const filteredVendors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return vendors;
    return vendors.filter(
      (v) =>
        (v.shopName || '').toLowerCase().includes(q) ||
        (v.ownerName || '').toLowerCase().includes(q) ||
        (v.email || '').toLowerCase().includes(q) ||
        (v.location || '').toLowerCase().includes(q)
    );
  }, [vendors, searchQuery]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const roleMatch = userRoleFilter === 'ALL' || u.role === userRoleFilter;
      const queryMatch =
        !q ||
        (u.fullName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q);
      return roleMatch && queryMatch;
    });
  }, [users, searchQuery, userRoleFilter]);

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      const statusMatch = complaintFilter === 'ALL' || c.status === complaintFilter;
      const queryMatch =
        !q ||
        (c.subject || '').toLowerCase().includes(q) ||
        (c.vendorShopName || '').toLowerCase().includes(q) ||
        (c.studentName || '').toLowerCase().includes(q);
      return statusMatch && queryMatch;
    });
  }, [complaints, complaintFilter, searchQuery]);

  const navItems = [
    { key: 'OVERVIEW', icon: <ChartIcon size={17} />, label: 'Overview' },
    {
      key: 'PENDING',
      icon: <ClockIcon size={17} />,
      label: 'Pending Vendors',
      badge: overview?.pendingVendors || 0,
    },
    { key: 'APPROVED', icon: <CheckIcon size={17} />, label: 'Approved Vendors' },
    { key: 'ALL', icon: <StoreIcon size={17} />, label: 'All Vendors' },
    { key: 'USERS', icon: <UsersIcon size={17} />, label: 'Students & Staff' },
    {
      key: 'COMPLAINTS',
      icon: <MessageIcon size={17} />,
      label: 'Complaints',
      badge: overview?.openComplaints || 0,
    },
    { key: 'AUDIT', icon: <FileTextIcon size={17} />, label: 'Audit Logs' },
    { key: 'PROFILE', icon: <UserIcon size={17} />, label: 'Profile & Security' },
  ];

  return (
    <DashboardShell
      navItems={navItems}
      activeKey={tab}
      onSelectNav={setTab}
      greeting="College Admin Portal"
      subtitle={`Manage vendors, users, and complaints for ${user?.collegeName || user?.collegeCode}.`}
      roleLabel="Role: College Admin"
      globalSearchProps={{
        placeholder: 'Search vendors, users, or complaints...',
        value: searchQuery,
        onChange: setSearchQuery,
      }}
      extraHeaderSlot={
        <div className="row-gap" style={{ gap: 8 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleExportCsv}>
            <DownloadIcon size={14} />
            <span>Export CSV</span>
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => loadData(tab)}>
            <RefreshIcon size={14} />
            <span>Refresh</span>
          </button>
        </div>
      }
    >
      {loading && tab !== 'PROFILE' ? (
        <div className="card">
          <div className="skeleton-line" style={{ width: '40%', marginBottom: 12 }} />
          <div className="skeleton-line" style={{ width: '100%', height: 110 }} />
        </div>
      ) : tab === 'OVERVIEW' ? (
        <>
          <div className="kpi-grid-4" style={{ marginBottom: 18 }}>
            <div className="kpi-card">
              <span className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                <StoreIcon size={19} />
              </span>
              <div>
                <div className="kpi-label">Approved Vendors</div>
                <div className="kpi-value">
                  {overview?.approvedVendors ?? 0} / {overview?.totalVendors ?? 0}
                </div>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}>
                <ClockIcon size={19} />
              </span>
              <div>
                <div className="kpi-label">Pending Approvals</div>
                <div className="kpi-value">{overview?.pendingVendors ?? 0}</div>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
                <UsersIcon size={19} />
              </span>
              <div>
                <div className="kpi-label">Students &amp; Staff</div>
                <div className="kpi-value">{overview?.totalStudentsAndStaff ?? 0}</div>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
                ₹
              </span>
              <div>
                <div className="kpi-label">College Revenue</div>
                <div className="kpi-value">₹{Number(overview?.totalRevenue || 0).toFixed(0)}</div>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                <ChartIcon size={19} />
              </span>
              <div>
                <div className="kpi-label">Total / Active Orders</div>
                <div className="kpi-value">
                  {overview?.totalOrders ?? 0} ({overview?.activeOrders ?? 0} live)
                </div>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
                <AlertIcon size={19} />
              </span>
              <div>
                <div className="kpi-label">Open Complaints</div>
                <div className="kpi-value">{overview?.openComplaints ?? 0}</div>
              </div>
            </div>
          </div>

          <section className="card">
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Vendor Performance Summary</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleExportCsv}>
                <DownloadIcon size={14} />
                <span>Download Orders Report</span>
              </button>
            </div>
            {(overview?.vendorPerformance || []).length === 0 ? (
              <div className="empty-state">No vendors registered in your college yet.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Shop</th>
                      <th>Status</th>
                      <th>Availability</th>
                      <th>Orders</th>
                      <th>Completed</th>
                      <th>Rating</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.vendorPerformance.map((vp) => (
                      <tr key={vp.vendorId}>
                        <td style={{ fontWeight: 700 }}>{vp.shopName}</td>
                        <td>
                          <StatusBadge status={vp.approvalStatus} />
                        </td>
                        <td>
                          <span className={`badge ${vp.available ? 'badge-success' : 'badge-muted'}`}>
                            {vp.available ? 'OPEN' : 'CLOSED'}
                          </span>
                        </td>
                        <td>{vp.totalOrders}</td>
                        <td>{vp.completedOrders}</td>
                        <td>
                          {vp.reviewCount > 0 ? (
                            <span className="star-row">
                              <StarIcon size={14} filled />
                              <strong>{vp.averageRating}</strong>
                              <span className="muted">({vp.reviewCount})</span>
                            </span>
                          ) : (
                            <span className="muted">No reviews</span>
                          )}
                        </td>
                        <td style={{ fontWeight: 700, color: 'var(--success)' }}>
                          ₹{Number(vp.revenue || 0).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : tab === 'USERS' ? (
        <section className="card">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <h3 style={{ margin: 0 }}>Campus Students &amp; Staff ({filteredUsers.length})</h3>
            <div className="row-gap">
              {['ALL', 'STUDENT', 'STAFF'].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`btn btn-sm ${userRoleFilter === r ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setUserRoleFilter(r)}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="empty-state">No matching student or staff accounts found.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Orders</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.fullName}</td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`badge ${u.role === 'STAFF' ? 'badge-staff' : 'badge-primary'}`}>
                          {u.role}
                          {u.role === 'STAFF' && u.staffVerified ? ' (Verified)' : ''}
                        </span>
                      </td>
                      <td>{u.orderCount}</td>
                      <td>
                        <span className={`badge ${u.active ? 'badge-success' : 'badge-danger'}`}>
                          {u.active ? 'ACTIVE' : 'DISABLED'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${u.active ? 'btn-danger' : 'btn-success'}`}
                          onClick={() => handleToggleUserStatus(u)}
                        >
                          {u.active ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : tab === 'COMPLAINTS' ? (
        <>
          <div className="row-gap" style={{ marginBottom: 14 }}>
            {['ALL', 'OPEN', 'RESOLVED', 'DISMISSED'].map((st) => (
              <button
                key={st}
                type="button"
                className={`btn btn-sm ${complaintFilter === st ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setComplaintFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
          {filteredComplaints.length === 0 ? (
            <div className="empty-state">No complaints match this filter.</div>
          ) : (
            <div className="grid-2">
              {filteredComplaints.map((c) => (
                <div key={c.id} className="card">
                  <div className="row-between" style={{ marginBottom: 6 }}>
                    <strong>{c.subject}</strong>
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="muted" style={{ fontSize: '0.84rem', marginBottom: 6 }}>
                    From: <strong>{c.studentName}</strong> ({c.studentEmail}) • Against:{' '}
                    <strong>{c.vendorShopName}</strong>
                    {c.orderId ? ` • Order #${c.orderId}` : ''}
                  </div>
                  <p style={{ margin: '0 0 10px', fontSize: '0.92rem' }}>{c.message}</p>
                  {c.adminReply && (
                    <div className="alert alert-success" style={{ padding: '8px 12px', marginBottom: 10 }}>
                      <strong>Your Reply:</strong> {c.adminReply}
                    </div>
                  )}
                  <div className="row-gap">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setReplyTarget(c);
                        setReplyForm({ status: 'RESOLVED', adminReply: c.adminReply || '' });
                      }}
                    >
                      Reply / Update Status
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleVendorAction(c.vendorId, 'delete', c.vendorShopName)}
                    >
                      Reject &amp; Disable Vendor
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : tab === 'AUDIT' ? (
        <section className="card">
          <h3 style={{ marginTop: 0 }}>College Audit Logs ({auditLogs.length})</h3>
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
      ) : tab === 'PROFILE' ? (
        <ProfileSettingsPanel />
      ) : filteredVendors.length === 0 ? (
        <div className="empty-state">No vendors found in this tab.</div>
      ) : (
        <div className="grid-3">
          {filteredVendors.map((v) => (
            <div key={v.vendorId} className="card">
              <div className="row-between" style={{ marginBottom: 8 }}>
                <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{v.shopName}</h3>
                <StatusBadge status={v.approvalStatus} />
              </div>
              <p className="muted" style={{ margin: '0 0 8px' }}>
                {v.description || 'No description provided'}
              </p>
              <div style={{ fontSize: '0.85rem', marginBottom: 10 }}>
                <div>
                  <strong>Owner:</strong> {v.ownerName} ({v.email})
                </div>
                <div>
                  <strong>Location:</strong> {v.location}
                </div>
                <div>
                  <strong>Account:</strong> {v.active ? 'Active' : 'Deactivated'}
                </div>
                {v.reviewCount > 0 && (
                  <div className="star-row" style={{ marginTop: 4 }}>
                    <StarIcon size={14} filled />
                    <strong>{v.averageRating}</strong>
                    <span className="muted">({v.reviewCount} reviews)</span>
                  </div>
                )}
              </div>
              <div className="row-gap" style={{ marginBottom: 14 }}>
                {(v.categories || []).map((cat) => (
                  <span key={cat} className="badge badge-primary">
                    {cat === 'OTHER' && v.customCategory ? v.customCategory : cat}
                  </span>
                ))}
              </div>

              <div className="row-gap">
                {v.approvalStatus === 'PENDING' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={() => handleVendorAction(v.vendorId, 'approve', v.shopName)}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleVendorAction(v.vendorId, 'reject', v.shopName)}
                    >
                      Reject
                    </button>
                  </>
                )}
                {v.active && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => handleVendorAction(v.vendorId, 'delete', v.shopName)}
                  >
                    Remove / Disable
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {replyTarget && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2 style={{ marginTop: 0 }}>Resolve Complaint #{replyTarget.id}</h2>
            <p className="muted">
              Against <strong>{replyTarget.vendorShopName}</strong>
            </p>
            <form onSubmit={handleSaveComplaintReply}>
              <div className="form-group">
                <label>Status</label>
                <select
                  className="select"
                  value={replyForm.status}
                  onChange={(e) => setReplyForm({ ...replyForm, status: e.target.value })}
                >
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="DISMISSED">DISMISSED</option>
                  <option value="OPEN">OPEN</option>
                </select>
              </div>
              <div className="form-group">
                <label>Resolution Message to Student</label>
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="Describe the action taken..."
                  value={replyForm.adminReply}
                  onChange={(e) => setReplyForm({ ...replyForm, adminReply: e.target.value })}
                  required
                />
              </div>
              <div className="row-gap">
                <button type="submit" className="btn btn-primary">
                  Save &amp; Notify Student
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setReplyTarget(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant || 'danger'}
        onConfirm={confirmState?.onConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </DashboardShell>
  );
}
