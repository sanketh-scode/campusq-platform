import React, { useEffect, useMemo, useState } from 'react';
import DashboardShell from '../components/DashboardShell';
import StatusBadge from '../components/StatusBadge';
import InvoiceModal from '../components/InvoiceModal';
import ConfirmModal from '../components/ConfirmModal';
import ProfileSettingsPanel from '../components/ProfileSettingsPanel';
import VendorAnalyticsPanel from '../components/VendorAnalyticsPanel';
import { campusqApi } from '../api/apiClient';
import { useToast } from '../context/ToastContext';
import { SAMPLE_TEMPLATES, fileToBase64DataUrl } from '../data/sampleCatalog';
import {
  AlertIcon,
  BagIcon,
  ChartIcon,
  CheckIcon,
  ClockIcon,
  DownloadIcon,
  EditIcon,
  EyeIcon,
  HomeIcon,
  LayersIcon,
  MapPinIcon,
  MessageIcon,
  QrIcon,
  RefreshIcon,
  SettingsIcon,
  StarIcon,
  StoreIcon,
  TrashIcon,
  UploadIcon,
  UserIcon,
} from '../components/Icons';

const ALL_CATEGORIES = ['CANTEEN', 'XEROX', 'STATIONERY', 'OTHER'];
const ALL_SAMPLE_ITEMS = Object.values(SAMPLE_TEMPLATES).flat();

const EMPTY_PRODUCT = {
  id: null,
  name: '',
  description: '',
  price: '',
  stockQuantity: '',
  isServiceItem: false,
  imageUrl: '',
};

function getProductImage(product) {
  if (product.imageUrl) return product.imageUrl;
  const match = ALL_SAMPLE_ITEMS.find(
    (item) => item.name.toLowerCase() === (product.name || '').toLowerCase()
  );
  return match ? match.imageUrl : null;
}

export default function VendorDashboard() {
  const { showToast } = useToast();
  const [navTab, setNavTab] = useState('DASHBOARD');
  const [templateCat, setTemplateCat] = useState('CANTEEN');
  const [menuSearch, setMenuSearch] = useState('');
  const [menuFilter, setMenuFilter] = useState('ALL');
  const [selectedProductIds, setSelectedProductIds] = useState([]);

  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [staffOnlyOrders, setStaffOnlyOrders] = useState(false);
  const [pickupCodeInput, setPickupCodeInput] = useState('');

  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [loading, setLoading] = useState(true);

  const [prepTimes, setPrepTimes] = useState({});
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [demoteModal, setDemoteModal] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [profileForm, setProfileForm] = useState({
    shopName: '',
    description: '',
    location: '',
    available: true,
    categories: [],
    customCategory: '',
    qrCodeImage: '',
    shopImage: '',
  });

  const loadAll = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const prof = await campusqApi.getVendorProfile();
      setProfile(prof);
      if (prof?.categories?.[0] && !silent) {
        setTemplateCat(prof.categories[0]);
      }
      setProfileForm({
        shopName: prof.shopName || '',
        description: prof.description || '',
        location: prof.location || '',
        available: !!prof.available,
        categories: prof.categories || [],
        customCategory: prof.customCategory || '',
        qrCodeImage: prof.qrCodeImage || '',
        shopImage: prof.shopImage || '',
      });

      if (prof.approvalStatus === 'APPROVED') {
        const [ordRes, prodRes, revRes] = await Promise.allSettled([
          campusqApi.getVendorOrders(),
          campusqApi.getVendorProducts(),
          campusqApi.getMyVendorReviews(),
        ]);
        if (ordRes.status === 'fulfilled') setOrders(ordRes.value || []);
        if (prodRes.status === 'fulfilled') setProducts(prodRes.value || []);
        if (revRes.status === 'fulfilled') setReviews(revRes.value || []);
      }
    } catch (err) {
      if (!silent) showToast(err.message || 'Failed to load vendor workspace', 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    const timer = setInterval(() => {
      if (!document.hidden) loadAll(true);
    }, 25000);
    return () => clearInterval(timer);
  }, []);

  const handleToggleShopOpen = async () => {
    if (!profile) return;
    const nextOpen = !profile.available;
    try {
      const updated = await campusqApi.updateVendorProfile({
        shopName: profile.shopName,
        description: profile.description,
        location: profile.location,
        available: nextOpen,
        categories: profile.categories,
        customCategory: profile.customCategory,
        qrCodeImage: profile.qrCodeImage,
        shopImage: profile.shopImage,
      });
      setProfile(updated);
      setProfileForm((prev) => ({ ...prev, available: updated.available }));
      showToast(`Shop is now ${updated.available ? 'OPEN' : 'CLOSED'} for orders.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOrderStatus = async (orderId, nextStatus, estimatedPrepMinutes = null) => {
    try {
      const updated = await campusqApi.updateOrderStatus(orderId, nextStatus, estimatedPrepMinutes);
      showToast(
        `Order #${updated.orderId} (Token #${updated.tokenNumber}) moved to ${updated.status.replace(/_/g, ' ')}.`,
        'success'
      );
      loadAll(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleConfirmPayment = async (orderId) => {
    try {
      const updated = await campusqApi.confirmOrderPayment(orderId);
      showToast(`Payment confirmed as PAID for Token #${updated.tokenNumber}!`, 'success');
      loadAll(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleClearVendorHistory = () => {
    const historyCount = orders.filter(
      (o) => o.status === 'COMPLETED' || o.status === 'CANCELLED'
    ).length;
    if (historyCount === 0) return;

    setConfirmState({
      title: 'Clear Completed & Cancelled Orders',
      message: `Hide ${historyCount} completed/cancelled order(s) from your Orders list? Active orders stay visible and revenue analytics remain intact.`,
      confirmLabel: 'Clear History',
      onConfirm: async () => {
        setConfirmState(null);
        try {
          const res = await campusqApi.clearVendorOrderHistory();
          showToast(res.message || 'Vendor order history cleared.', 'success');
          loadAll(true);
        } catch (err) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  const handleDownloadXeroxFile = async (order) => {
    try {
      let dataUrl = order.xeroxFileData;
      let fileName = order.xeroxFileName || 'xerox-file';
      if (!dataUrl) {
        const fileRes = await campusqApi.downloadOrderXeroxFile(order.orderId);
        dataUrl = fileRes.fileData;
        fileName = fileRes.fileName || fileName;
      }
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = fileName;
      link.click();
    } catch (err) {
      showToast(err.message || 'Failed to download Xerox file', 'error');
    }
  };

  const handleVerifyPickup = async (e, explicitOrderId = null, explicitCode = null) => {
    if (e) e.preventDefault();
    const code = (explicitCode ?? pickupCodeInput).trim().toUpperCase();
    if (!code) {
      showToast('Enter a 6-character pickup code.', 'error');
      return;
    }
    try {
      const completed = await campusqApi.verifyPickupByVendor({
        orderId: explicitOrderId,
        pickupCode: code,
      });
      showToast(`Verified! Token #${completed.tokenNumber} marked COMPLETED.`, 'success');
      if (!explicitCode) setPickupCodeInput('');
      loadAll(true);
    } catch (err) {
      showToast(err.message || 'Pickup verification failed', 'error');
    }
  };

  const handleConfirmStaff = async (studentId) => {
    try {
      const res = await campusqApi.verifyStaffMember(studentId, true);
      showToast(res.message, 'success');
      loadAll(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDemoteStaff = async () => {
    if (!demoteModal) return;
    try {
      const res = await campusqApi.verifyStaffMember(demoteModal.studentId, false);
      showToast(res.message, 'success');
      setDemoteModal(null);
      loadAll(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleProductImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToBase64DataUrl(file);
      setProductForm((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleShopImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToBase64DataUrl(file);
      setProfileForm((prev) => ({ ...prev, shopImage: dataUrl }));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleQrUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToBase64DataUrl(file);
      setProfileForm((prev) => ({ ...prev, qrCodeImage: dataUrl }));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleQuickAddTemplate = async (tpl) => {
    try {
      await campusqApi.addProduct({
        name: tpl.name,
        description: tpl.description,
        price: tpl.price,
        stockQuantity: tpl.stockQuantity,
        imageUrl: tpl.imageUrl,
      });
      showToast(`Added "${tpl.name}" to your catalog!`, 'success');
      loadAll(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const payload = {
      name: productForm.name,
      description: productForm.description,
      price: Number(productForm.price),
      stockQuantity: productForm.isServiceItem
        ? null
        : productForm.stockQuantity === ''
        ? 0
        : Number(productForm.stockQuantity),
      imageUrl: productForm.imageUrl || null,
    };

    try {
      if (productForm.id) {
        await campusqApi.updateProduct(productForm.id, payload);
        showToast(`Product "${payload.name}" updated.`, 'success');
      } else {
        await campusqApi.addProduct(payload);
        showToast(`Product "${payload.name}" added.`, 'success');
      }
      setProductForm(EMPTY_PRODUCT);
      loadAll(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleEditProduct = (p) => {
    setProductForm({
      id: p.id,
      name: p.name,
      description: p.description || '',
      price: String(p.price),
      stockQuantity: p.stockQuantity === null ? '' : String(p.stockQuantity),
      isServiceItem: p.stockQuantity === null,
      imageUrl: p.imageUrl || '',
    });
    setNavTab('DASHBOARD');
  };

  const handleToggleProduct = async (p) => {
    try {
      await campusqApi.toggleProductAvailability(p.id, !p.available);
      showToast(`"${p.name}" is now ${!p.available ? 'available' : 'hidden'}.`, 'success');
      loadAll(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteProduct = (p) => {
    setConfirmState({
      title: 'Remove Product',
      message: `Remove "${p.name}" from your active catalog? Existing order history stays intact.`,
      confirmLabel: 'Remove',
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await campusqApi.deleteProduct(p.id);
          showToast(`"${p.name}" removed.`, 'success');
          loadAll(true);
        } catch (err) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  const handleBulkAction = async (action, stockDelta = null) => {
    if (selectedProductIds.length === 0) return;
    try {
      await campusqApi.bulkUpdateProducts({
        productIds: selectedProductIds,
        action,
        stockDelta,
      });
      showToast(`Updated ${selectedProductIds.length} product(s).`, 'success');
      setSelectedProductIds([]);
      loadAll(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const updated = await campusqApi.updateVendorProfile(profileForm);
      setProfile(updated);
      showToast('Shop settings & QR scanner updated.', 'success');
      loadAll(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReplyReview = async (e, reviewId) => {
    e.preventDefault();
    const reply = (replyDrafts[reviewId] || '').trim();
    if (!reply) return;
    try {
      await campusqApi.replyToVendorReview(reviewId, reply);
      showToast('Reply published and student notified.', 'success');
      setReplyDrafts((prev) => ({ ...prev, [reviewId]: '' }));
      loadAll(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleProfileCategory = (cat) => {
    setProfileForm((prev) => {
      const exists = prev.categories.includes(cat);
      return {
        ...prev,
        categories: exists
          ? prev.categories.filter((c) => c !== cat)
          : [...prev.categories, cat],
      };
    });
  };

  const isApproved = profile?.approvalStatus === 'APPROVED';
  const pendingCount = orders.filter(
    (o) => o.status === 'PENDING' || o.status === 'AWAITING_PAYMENT'
  ).length;
  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysOrders = orders.filter((o) => o.tokenDate === todayStr);
  const todaysSales = todaysOrders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const lowStockItems = useMemo(
    () => products.filter((p) => p.stockQuantity !== null && p.stockQuantity <= 8),
    [products]
  );

  const filteredMenu = useMemo(() => {
    return products.filter((p) => {
      const matchesQuery =
        !menuSearch.trim() ||
        (p.name || '').toLowerCase().includes(menuSearch.trim().toLowerCase());
      const matchesFilter =
        menuFilter === 'ALL' ||
        (menuFilter === 'AVAILABLE' && p.available) ||
        (menuFilter === 'HIDDEN' && !p.available) ||
        (menuFilter === 'LOW_STOCK' && p.stockQuantity !== null && p.stockQuantity <= 8);
      return matchesQuery && matchesFilter;
    });
  }, [products, menuSearch, menuFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const statusOk = orderStatusFilter === 'ALL' || o.status === orderStatusFilter;
      const staffOk = !staffOnlyOrders || o.staffOrder;
      const queryOk =
        !q ||
        String(o.tokenNumber).includes(q) ||
        String(o.orderId).includes(q) ||
        (o.studentName || '').toLowerCase().includes(q) ||
        (o.pickupCode || '').toLowerCase().includes(q);
      return statusOk && staffOk && queryOk;
    });
  }, [orders, orderStatusFilter, staffOnlyOrders, orderSearch]);

  const navItems = [
    { key: 'DASHBOARD', icon: <HomeIcon size={17} />, label: 'Dashboard' },
    { key: 'ORDERS', icon: <BagIcon size={17} />, label: 'Orders', badge: pendingCount },
    { key: 'TEMPLATES', icon: <LayersIcon size={17} />, label: 'Quick Add' },
    { key: 'ANALYTICS', icon: <ChartIcon size={17} />, label: 'Analytics' },
    { key: 'REVIEWS', icon: <StarIcon size={17} />, label: 'Reviews', badge: reviews.length },
    { key: 'SETTINGS', icon: <SettingsIcon size={17} />, label: 'Shop Settings' },
    { key: 'QR', icon: <QrIcon size={17} />, label: 'UPI QR' },
    { key: 'PROFILE', icon: <UserIcon size={17} />, label: 'Account' },
  ];

  const primaryCat = profile?.categories?.[0] || 'CANTEEN';
  const defaultBanner =
    primaryCat === 'XEROX'
      ? '/cat-xerox.jpg'
      : primaryCat === 'STATIONERY'
      ? '/cat-stationery.jpg'
      : '/cat-canteen.jpg';

  return (
    <DashboardShell
      navItems={navItems}
      activeKey={navTab}
      onSelectNav={setNavTab}
      greeting="Vendor Workspace"
      subtitle="Manage live orders, menu inventory, pickup passes, and revenue analytics."
      roleLabel={`Vendor (${primaryCat})`}
      extraHeaderSlot={
        <div className="row-gap" style={{ gap: 8 }}>
          {isApproved && (
            <button
              type="button"
              className={`btn btn-sm ${profile?.available ? 'btn-success' : 'btn-outline'}`}
              onClick={handleToggleShopOpen}
            >
              {profile?.available ? 'Shop Open' : 'Shop Closed'}
            </button>
          )}
          <button type="button" className="btn btn-outline btn-sm" onClick={() => loadAll()}>
            <RefreshIcon size={14} />
            <span>Refresh</span>
          </button>
        </div>
      }
    >
      {loading ? (
        <div className="card">
          <div className="skeleton-line" style={{ width: '40%', marginBottom: 12 }} />
          <div className="skeleton-line" style={{ width: '100%', height: 140 }} />
        </div>
      ) : !isApproved ? (
        <div className="card">
          <div className="row-between">
            <div>
              <h2 style={{ margin: '0 0 6px' }}>{profile?.shopName}</h2>
              <p className="muted" style={{ margin: 0 }}>
                Your shop is currently awaiting approval from your College Admin.
              </p>
            </div>
            <StatusBadge status={profile?.approvalStatus} />
          </div>
        </div>
      ) : (
        <>
          {navTab === 'DASHBOARD' && (
            <>
              <div className="vendor-hero-row">
                <div className="hero-banner-v3" style={{ marginBottom: 0 }}>
                  <img
                    src={profile?.shopImage || defaultBanner}
                    alt={profile?.shopName}
                    className="hero-banner-bg"
                  />
                  <div className="hero-banner-overlay" />
                  <div className="hero-banner-body">
                    <h2>
                      Welcome, <span>{profile?.shopName}</span>
                    </h2>
                    <p>Accept orders, set preparation times, and serve your campus queue faster.</p>
                    <div className="row-gap">
                      <span className="hero-shop-select">
                        <MapPinIcon size={14} /> {profile?.location}
                      </span>
                      <button
                        type="button"
                        className="hero-shop-select"
                        onClick={handleToggleShopOpen}
                      >
                        {profile?.available ? '● OPEN (Click to Close)' : '● CLOSED (Click to Open)'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="kpi-grid-4">
                  <div className="kpi-card">
                    <span className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                      <BagIcon size={18} />
                    </span>
                    <div>
                      <div className="kpi-label">Today&apos;s Orders</div>
                      <div className="kpi-value">{todaysOrders.length}</div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <span className="kpi-icon" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
                      ₹
                    </span>
                    <div>
                      <div className="kpi-label">Today&apos;s Sales</div>
                      <div className="kpi-value">₹{todaysSales.toFixed(0)}</div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <span className="kpi-icon" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
                      <StoreIcon size={18} />
                    </span>
                    <div>
                      <div className="kpi-label">Menu Products</div>
                      <div className="kpi-value">{products.length}</div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <span className="kpi-icon" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}>
                      <ClockIcon size={18} />
                    </span>
                    <div>
                      <div className="kpi-label">Pending Queue</div>
                      <div className="kpi-value">{pendingCount}</div>
                    </div>
                  </div>
                </div>
              </div>

              {lowStockItems.length > 0 && (
                <div className="alert alert-warning row-between" style={{ marginBottom: 16 }}>
                  <div className="row-gap" style={{ gap: 8 }}>
                    <AlertIcon size={17} />
                    <span>
                      <strong>Low Stock Alert:</strong>{' '}
                      {lowStockItems.map((i) => `${i.name} (${i.stockQuantity})`).join(', ')}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setMenuFilter('LOW_STOCK')}
                  >
                    Filter Low Stock
                  </button>
                </div>
              )}

              <div className="workspace-split">
                <div>
                  <div className="row-between" style={{ marginBottom: 12 }}>
                    <h3 style={{ margin: 0 }}>Your Menu ({filteredMenu.length})</h3>
                    <div className="row-gap">
                      <input
                        className="search-input"
                        style={{ minWidth: 180 }}
                        placeholder="Search products..."
                        value={menuSearch}
                        onChange={(e) => setMenuSearch(e.target.value)}
                      />
                      <select
                        className="select"
                        style={{ width: 'auto' }}
                        value={menuFilter}
                        onChange={(e) => setMenuFilter(e.target.value)}
                      >
                        <option value="ALL">All Items</option>
                        <option value="AVAILABLE">Available</option>
                        <option value="HIDDEN">Hidden</option>
                        <option value="LOW_STOCK">Low Stock (≤ 8)</option>
                      </select>
                    </div>
                  </div>

                  {selectedProductIds.length > 0 && (
                    <div
                      className="card row-between"
                      style={{
                        marginBottom: 12,
                        padding: '10px 14px',
                        background: 'var(--primary-soft)',
                        borderColor: 'var(--primary-border)',
                      }}
                    >
                      <strong>{selectedProductIds.length} item(s) selected</strong>
                      <div className="row-gap" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() => handleBulkAction('ENABLE')}
                        >
                          Enable
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleBulkAction('DISABLE')}
                        >
                          Hide
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleBulkAction('RESTOCK', 10)}
                        >
                          +10 Stock
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setSelectedProductIds([])}
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  )}

                  {filteredMenu.length === 0 ? (
                    <div className="empty-state">
                      No matching products. Add one on the right or use Quick Add templates.
                    </div>
                  ) : (
                    <div className="grid-products-v3">
                      {filteredMenu.map((p) => {
                        const checked = selectedProductIds.includes(p.id);
                        return (
                          <div key={p.id} className="product-card-v3">
                            <div className="product-img-wrap">
                              {getProductImage(p) ? (
                                <img
                                  src={getProductImage(p)}
                                  alt={p.name}
                                  className="product-img-v3"
                                />
                              ) : (
                                <div
                                  className="product-img-v3"
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'var(--text-muted)',
                                  }}
                                >
                                  <BagIcon size={32} />
                                </div>
                              )}
                              <label
                                style={{
                                  position: 'absolute',
                                  top: 8,
                                  left: 8,
                                  background: 'rgba(15,23,42,0.72)',
                                  borderRadius: 8,
                                  padding: '3px 6px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  cursor: 'pointer',
                                }}
                                title="Select for bulk action"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setSelectedProductIds((prev) =>
                                      checked ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                                    )
                                  }
                                />
                              </label>
                            </div>
                            <div className="product-body-v3">
                              <div>
                                <div className="row-between">
                                  <strong style={{ fontSize: '0.94rem' }}>{p.name}</strong>
                                  <span
                                    className={`badge ${p.available ? 'badge-success' : 'badge-muted'}`}
                                  >
                                    {p.available ? 'Active' : 'Hidden'}
                                  </span>
                                </div>
                                <strong style={{ color: 'var(--success)', fontSize: '1.05rem' }}>
                                  ₹{Number(p.price).toFixed(0)}
                                </strong>
                              </div>

                              <div className="row-between">
                                <span
                                  className={`badge ${
                                    p.stockQuantity === null
                                      ? 'badge-info'
                                      : p.stockQuantity <= 8
                                      ? 'badge-warning'
                                      : 'badge-success'
                                  }`}
                                >
                                  {p.stockQuantity === null ? 'Service' : `Stock: ${p.stockQuantity}`}
                                </span>
                                <div className="row-gap" style={{ gap: 5 }}>
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    title="Edit"
                                    onClick={() => handleEditProduct(p)}
                                  >
                                    <EditIcon size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    title={p.available ? 'Hide' : 'Show'}
                                    onClick={() => handleToggleProduct(p)}
                                  >
                                    <EyeIcon size={13} off={!p.available} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    title="Delete"
                                    onClick={() => handleDeleteProduct(p)}
                                  >
                                    <TrashIcon size={13} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <aside className="sticky-panel">
                  <div className="card">
                    <h3 style={{ marginTop: 0 }}>
                      {productForm.id ? 'Edit Product' : 'Add New Product'}
                    </h3>
                    <form onSubmit={handleSaveProduct}>
                      <div className="form-group">
                        <label>Product Name *</label>
                        <input
                          className="input"
                          placeholder="e.g. Masala Dosa"
                          value={productForm.name}
                          onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                          required
                        />
                      </div>

                      <div className="grid-2" style={{ gap: 10 }}>
                        <div className="form-group">
                          <label>Price (₹) *</label>
                          <input
                            type="number"
                            step="0.01"
                            min="1"
                            className="input"
                            placeholder="45"
                            value={productForm.price}
                            onChange={(e) =>
                              setProductForm({ ...productForm, price: e.target.value })
                            }
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label>Stock</label>
                          <input
                            type="number"
                            min="0"
                            className="input"
                            placeholder="50"
                            disabled={productForm.isServiceItem}
                            value={productForm.stockQuantity}
                            onChange={(e) =>
                              setProductForm({ ...productForm, stockQuantity: e.target.value })
                            }
                          />
                        </div>
                      </div>

                      <label
                        className="row-gap"
                        style={{ marginBottom: 12, fontSize: '0.84rem', fontWeight: 600 }}
                      >
                        <input
                          type="checkbox"
                          checked={productForm.isServiceItem}
                          onChange={(e) =>
                            setProductForm({ ...productForm, isServiceItem: e.target.checked })
                          }
                        />
                        Service item (unlimited stock, e.g. Xerox)
                      </label>

                      <div className="form-group">
                        <label>Description</label>
                        <textarea
                          className="textarea"
                          rows={2}
                          placeholder="Short description about the item..."
                          value={productForm.description}
                          onChange={(e) =>
                            setProductForm({ ...productForm, description: e.target.value })
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>Product Image</label>
                        <label className="dropzone-box" style={{ padding: 14 }}>
                          <UploadIcon size={20} />
                          <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                            Click to upload PNG, JPG (Max 2 MB)
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={handleProductImageUpload}
                          />
                        </label>
                        {productForm.imageUrl && (
                          <img
                            src={productForm.imageUrl}
                            alt="Preview"
                            style={{
                              marginTop: 8,
                              width: '100%',
                              height: 110,
                              objectFit: 'cover',
                              borderRadius: 10,
                            }}
                          />
                        )}
                      </div>

                      <div className="row-gap">
                        <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                          {productForm.id ? 'Save Changes' : '+ Add Product'}
                        </button>
                        {productForm.id && (
                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => setProductForm(EMPTY_PRODUCT)}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  </div>
                </aside>
              </div>
            </>
          )}

          {navTab === 'ORDERS' && (
            <>
              <div className="card" style={{ marginBottom: 16 }}>
                <div className="row-between" style={{ gap: 12 }}>
                  <div className="row-gap" style={{ flex: 1 }}>
                    <input
                      className="search-input"
                      placeholder="Search by Token #, Order #, Student, or Pickup Code..."
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                    />
                    <label className="row-gap" style={{ fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={staffOnlyOrders}
                        onChange={(e) => setStaffOnlyOrders(e.target.checked)}
                      />
                      Staff Priority Only
                    </label>
                  </div>

                  <form onSubmit={(e) => handleVerifyPickup(e)} className="row-gap">
                    <input
                      className="input"
                      style={{ width: 170 }}
                      placeholder="Pickup code (e.g. CQ8K4M)"
                      value={pickupCodeInput}
                      onChange={(e) => setPickupCodeInput(e.target.value.toUpperCase())}
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      <QrIcon size={14} />
                      <span>Verify Pickup</span>
                    </button>
                  </form>
                </div>

                <div className="row-between" style={{ marginTop: 12, gap: 8 }}>
                  <div className="row-gap">
                    {[
                      'ALL',
                      'PENDING',
                      'AWAITING_PAYMENT',
                      'PREPARING',
                      'READY',
                      'COMPLETED',
                      'CANCELLED',
                    ].map((st) => {
                      const count =
                        st === 'ALL' ? orders.length : orders.filter((o) => o.status === st).length;
                      return (
                        <button
                          key={st}
                          type="button"
                          className={`btn btn-sm ${
                            orderStatusFilter === st ? 'btn-primary' : 'btn-outline'
                          }`}
                          onClick={() => setOrderStatusFilter(st)}
                        >
                          {st.replace('_', ' ')} ({count})
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ color: 'var(--danger)' }}
                    disabled={
                      orders.filter((o) => o.status === 'COMPLETED' || o.status === 'CANCELLED')
                        .length === 0
                    }
                    onClick={handleClearVendorHistory}
                  >
                    <TrashIcon size={14} />
                    <span>
                      Clear History (
                      {
                        orders.filter((o) => o.status === 'COMPLETED' || o.status === 'CANCELLED')
                          .length
                      }
                      )
                    </span>
                  </button>
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="empty-state">No orders match your filters.</div>
              ) : (
                <div className="grid-2">
                  {filteredOrders.map((order) => (
                    <div key={order.orderId} className="card">
                      <div className="row-between" style={{ marginBottom: 10 }}>
                        <div className="row-gap">
                          <div className="token-box">
                            <span className="token-label">Token</span>
                            <span className="token-num">#{order.tokenNumber}</span>
                          </div>
                          <div>
                            <div style={{ fontWeight: 700 }}>
                              {order.studentName}{' '}
                              {order.staffOrder && (
                                <span className="badge badge-staff">STAFF PRIORITY</span>
                              )}
                            </div>
                            <div className="muted" style={{ fontSize: '0.82rem' }}>
                              Order #{order.orderId} • {order.tokenDate}
                              {order.pickupCode ? ` • Pass: ${order.pickupCode}` : ''}
                            </div>
                          </div>
                        </div>
                        <StatusBadge status={order.status} />
                      </div>

                      {order.staffOrder && !order.studentStaffVerified && (
                        <div
                          className="alert alert-warning"
                          style={{ padding: '8px 10px', fontSize: '0.82rem' }}
                        >
                          <strong>Staff Verification:</strong> Confirm ID at counter or demote if not
                          staff.
                          <div className="row-gap" style={{ marginTop: 6 }}>
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => handleConfirmStaff(order.studentId)}
                            >
                              Confirm Staff
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() =>
                                setDemoteModal({
                                  studentId: order.studentId,
                                  studentName: order.studentName,
                                  step: 1,
                                })
                              }
                            >
                              Demote to Student
                            </button>
                          </div>
                        </div>
                      )}

                      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                        {(order.items || []).map((item, idx) => (
                          <div key={idx} className="row-between" style={{ fontSize: '0.9rem' }}>
                            <span>
                              {item.productName} × {item.quantity}
                            </span>
                            <span>₹{Number(item.subtotal).toFixed(2)}</span>
                          </div>
                        ))}
                        {order.specialNote && (
                          <div className="muted" style={{ marginTop: 6, fontSize: '0.84rem' }}>
                            <strong>Student Note:</strong> {order.specialNote}
                          </div>
                        )}
                        {order.xeroxConfig && (
                          <div className="muted" style={{ marginTop: 4, fontSize: '0.84rem' }}>
                            <strong>Xerox Config:</strong> {order.xeroxConfig}
                          </div>
                        )}
                        {(order.hasXeroxFile || order.xeroxFileData) && (
                          <div style={{ marginTop: 8 }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleDownloadXeroxFile(order)}
                            >
                              <DownloadIcon size={14} />
                              <span>Download {order.xeroxFileName || 'Xerox File'}</span>
                            </button>
                          </div>
                        )}
                        <div className="row-between" style={{ fontWeight: 800, marginTop: 10 }}>
                          <span>
                            {order.paymentMethod ? `${order.paymentMethod} • ` : ''}
                            {order.paymentStatus}
                            {order.paymentReference ? ` (Ref: ${order.paymentReference})` : ''}
                          </span>
                          <span>₹{Number(order.totalAmount).toFixed(2)}</span>
                        </div>
                      </div>

                      {order.estimatedPrepMinutes && (
                        <div className="muted row-gap" style={{ fontSize: '0.82rem', marginTop: 6, gap: 5 }}>
                          <ClockIcon size={13} />
                          <span>
                            <strong>Est. Prep Time:</strong> {order.estimatedPrepMinutes} mins
                          </span>
                        </div>
                      )}

                      <div className="row-gap" style={{ marginTop: 12 }}>
                        {order.status === 'PENDING' && (
                          <>
                            <select
                              className="select"
                              style={{ width: 'auto', padding: '5px 10px', fontSize: '0.82rem' }}
                              value={prepTimes[order.orderId] || 15}
                              onChange={(e) =>
                                setPrepTimes((prev) => ({
                                  ...prev,
                                  [order.orderId]: Number(e.target.value),
                                }))
                              }
                              aria-label="Estimated preparation time"
                            >
                              <option value={10}>Prep: 10 mins</option>
                              <option value={15}>Prep: 15 mins</option>
                              <option value={20}>Prep: 20 mins</option>
                              <option value={30}>Prep: 30 mins</option>
                              <option value={45}>Prep: 45 mins</option>
                            </select>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                handleOrderStatus(
                                  order.orderId,
                                  'AWAITING_PAYMENT',
                                  prepTimes[order.orderId] || 15
                                )
                              }
                            >
                              Accept &amp; Request Payment
                            </button>
                          </>
                        )}
                        {order.status !== 'CANCELLED' && order.paymentStatus !== 'PAID' && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ borderColor: 'var(--success)', color: 'var(--success)' }}
                            onClick={() => handleConfirmPayment(order.orderId)}
                          >
                            <CheckIcon size={14} />
                            <span>Confirm Payment</span>
                          </button>
                        )}
                        {order.status === 'COMPLETED' && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setInvoiceOrder(order)}
                          >
                            View Invoice
                          </button>
                        )}
                        {order.status === 'AWAITING_PAYMENT' && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => handleOrderStatus(order.orderId, 'PREPARING')}
                          >
                            Confirm Payment &amp; Prepare
                          </button>
                        )}
                        {order.status === 'PREPARING' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleOrderStatus(order.orderId, 'READY')}
                          >
                            Mark Ready for Pickup
                          </button>
                        )}
                        {order.status === 'READY' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => handleOrderStatus(order.orderId, 'COMPLETED')}
                            >
                              Complete Order
                            </button>
                            {order.pickupCode && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() =>
                                  handleVerifyPickup(null, order.orderId, order.pickupCode)
                                }
                              >
                                Verify Pass ({order.pickupCode})
                              </button>
                            )}
                          </>
                        )}
                        {['PENDING', 'AWAITING_PAYMENT', 'PREPARING'].includes(order.status) && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleOrderStatus(order.orderId, 'CANCELLED')}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {navTab === 'TEMPLATES' && (
            <div className="card">
              <div className="row-between" style={{ marginBottom: 14 }}>
                <div>
                  <h3 style={{ margin: 0 }}>Quick-Add Sample Templates</h3>
                  <p className="muted" style={{ margin: '2px 0 0' }}>
                    One-click add ready-made items into your active catalog.
                  </p>
                </div>
                <div className="row-gap">
                  {ALL_CATEGORIES.filter((c) => SAMPLE_TEMPLATES[c]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`btn btn-sm ${templateCat === cat ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setTemplateCat(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid-products-v3">
                {(SAMPLE_TEMPLATES[templateCat] || []).map((tpl) => (
                  <div key={tpl.name} className="product-card-v3">
                    <img src={tpl.imageUrl} alt={tpl.name} className="product-img-v3" />
                    <div className="product-body-v3">
                      <div>
                        <strong>{tpl.name}</strong>
                        <p className="muted" style={{ fontSize: '0.8rem', margin: '4px 0' }}>
                          {tpl.description}
                        </p>
                      </div>
                      <div className="row-between">
                        <strong>₹{tpl.price}</strong>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleQuickAddTemplate(tpl)}
                        >
                          + Quick Add
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {navTab === 'ANALYTICS' && (
            <VendorAnalyticsPanel onEditLowStockProduct={handleEditProduct} />
          )}

          {navTab === 'REVIEWS' && (
            <section className="card">
              <div className="section-title-row">
                <MessageIcon size={18} />
                <h3>Customer Ratings &amp; Feedback ({reviews.length})</h3>
              </div>
              {reviews.length === 0 ? (
                <div className="empty-state">No student reviews received yet.</div>
              ) : (
                <div className="grid-2">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="card" style={{ background: 'var(--surface-muted)' }}>
                      <div className="row-between" style={{ marginBottom: 6 }}>
                        <strong>{rev.studentName}</strong>
                        <span className="star-row">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <StarIcon key={i} size={14} filled={i < rev.rating} />
                          ))}
                        </span>
                      </div>
                      <div className="muted" style={{ fontSize: '0.78rem', marginBottom: 6 }}>
                        Order #{rev.orderId} •{' '}
                        {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : ''}
                      </div>
                      {rev.comment && <p style={{ margin: '0 0 10px', fontSize: '0.9rem' }}>{rev.comment}</p>}
                      {rev.vendorReply ? (
                        <div className="alert alert-success" style={{ marginBottom: 0 }}>
                          <strong>Your Reply:</strong> {rev.vendorReply}
                        </div>
                      ) : (
                        <form onSubmit={(e) => handleReplyReview(e, rev.id)} className="row-gap">
                          <input
                            className="input"
                            style={{ flex: 1 }}
                            placeholder="Write a reply to this customer..."
                            value={replyDrafts[rev.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                            }
                            required
                          />
                          <button type="submit" className="btn btn-primary btn-sm">
                            Reply
                          </button>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {navTab === 'SETTINGS' && (
            <div className="card" style={{ maxWidth: 680 }}>
              <h3 style={{ marginTop: 0 }}>Shop Settings &amp; Banner</h3>
              <form onSubmit={handleSaveProfile}>
                <div className="form-group">
                  <label>Shop Name</label>
                  <input
                    className="input"
                    value={profileForm.shopName}
                    onChange={(e) => setProfileForm({ ...profileForm, shopName: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Location</label>
                  <input
                    className="input"
                    value={profileForm.location}
                    onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    value={profileForm.description}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, description: e.target.value })
                    }
                  />
                </div>

                <label
                  className="row-gap"
                  style={{ marginBottom: 14, fontWeight: 700, fontSize: '0.9rem' }}
                >
                  <input
                    type="checkbox"
                    checked={profileForm.available}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, available: e.target.checked })
                    }
                  />
                  Shop is currently OPEN for student orders
                </label>

                <div className="form-group">
                  <label>Shop Categories</label>
                  <div className="row-gap">
                    {ALL_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`btn btn-sm ${
                          profileForm.categories.includes(cat) ? 'btn-primary' : 'btn-outline'
                        }`}
                        onClick={() => toggleProfileCategory(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {profileForm.categories.includes('OTHER') && (
                  <div className="form-group">
                    <label>Custom Category Label</label>
                    <input
                      className="input"
                      placeholder="e.g. Juice Center, Bakery"
                      value={profileForm.customCategory}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, customCategory: e.target.value })
                      }
                    />
                  </div>
                )}

                <div className="form-group">
                  <label>Custom Shop Cover Banner (Max 2 MB)</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="input"
                    onChange={handleShopImageUpload}
                  />
                  {profileForm.shopImage && (
                    <img
                      src={profileForm.shopImage}
                      alt="Shop cover"
                      style={{
                        marginTop: 8,
                        width: '100%',
                        height: 140,
                        objectFit: 'cover',
                        borderRadius: 12,
                      }}
                    />
                  )}
                </div>

                <button type="submit" className="btn btn-primary">
                  Save Shop Settings
                </button>
              </form>
            </div>
          )}

          {navTab === 'QR' && (
            <div className="card" style={{ maxWidth: 520 }}>
              <h3 style={{ marginTop: 0 }}>UPI QR Scanner for Student Payments</h3>
              <p className="muted">
                Upload your PhonePe / GPay / Paytm QR code so students can scan and pay once you
                accept their order.
              </p>
              <form onSubmit={handleSaveProfile}>
                <div className="form-group">
                  <label>Upload UPI QR Image (Max 2 MB)</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="input"
                    onChange={handleQrUpload}
                  />
                </div>
                {profileForm.qrCodeImage && (
                  <div style={{ textAlign: 'center', marginBottom: 14 }}>
                    <img
                      src={profileForm.qrCodeImage}
                      alt="Shop UPI QR"
                      style={{
                        width: 220,
                        height: 220,
                        objectFit: 'contain',
                        border: '1px solid var(--border)',
                        borderRadius: 12,
                        padding: 8,
                        background: '#fff',
                      }}
                    />
                  </div>
                )}
                <button type="submit" className="btn btn-primary">
                  Save QR Code
                </button>
              </form>
            </div>
          )}

          {navTab === 'PROFILE' && <ProfileSettingsPanel />}
        </>
      )}

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        onConfirm={confirmState?.onConfirm}
        onCancel={() => setConfirmState(null)}
      />

      {demoteModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2 style={{ marginTop: 0 }}>
              {demoteModal.step === 1
                ? 'Confirm Not a Staff Member (Step 1 of 2)'
                : 'Final Confirmation (Step 2 of 2)'}
            </h2>
            <p className="muted">
              {demoteModal.step === 1
                ? `Are you sure "${demoteModal.studentName}" is NOT a college staff member?`
                : `This will immediately convert "${demoteModal.studentName}" to a Student account and notify them.`}
            </p>
            <div className="row-gap">
              {demoteModal.step === 1 ? (
                <button
                  type="button"
                  className="btn btn-warning"
                  onClick={() => setDemoteModal({ ...demoteModal, step: 2 })}
                >
                  Continue to Final Step
                </button>
              ) : (
                <button type="button" className="btn btn-danger" onClick={handleDemoteStaff}>
                  Yes, Demote to Student
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setDemoteModal(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
