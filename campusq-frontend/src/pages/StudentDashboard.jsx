import React, { useEffect, useMemo, useState } from 'react';
import DashboardShell from '../components/DashboardShell';
import StatusBadge from '../components/StatusBadge';
import InvoiceModal from '../components/InvoiceModal';
import ConfirmModal from '../components/ConfirmModal';
import PickupQrBadge from '../components/PickupQrBadge';
import ProfileSettingsPanel from '../components/ProfileSettingsPanel';
import { RateOrderModal, VendorReviewsModal } from '../components/StudentReviewsModal';
import { campusqApi } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SAMPLE_TEMPLATES, fileToBase64DataUrl } from '../data/sampleCatalog';
import {
  AlertIcon,
  BagIcon,
  BellIcon,
  CartIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  FileTextIcon,
  HeartIcon,
  HomeIcon,
  MapPinIcon,
  MessageIcon,
  PenIcon,
  PrinterIcon,
  QrIcon,
  RefreshIcon,
  SparklesIcon,
  StarIcon,
  StoreIcon,
  TrashIcon,
  UploadIcon,
  UserIcon,
  UtensilsIcon,
} from '../components/Icons';

const CATEGORY_TABS = [
  { key: 'CANTEEN', label: 'Canteen', icon: <UtensilsIcon size={16} />, cover: '/cat-canteen.jpg' },
  { key: 'STATIONERY', label: 'Stationery', icon: <PenIcon size={16} />, cover: '/cat-stationery.jpg' },
  { key: 'XEROX', label: 'Xerox', icon: <PrinterIcon size={16} />, cover: '/cat-xerox.jpg' },
  { key: 'OTHER', label: 'Other', icon: <SparklesIcon size={16} />, cover: '/cat-stationery.jpg' },
  { key: 'ALL', label: 'All Shops', icon: <StoreIcon size={16} />, cover: '/cat-canteen.jpg' },
];

const ORDER_STEPS = [
  { key: 'AWAITING_PAYMENT', label: '1. Order Accepted' },
  { key: 'PREPARING', label: '2. Preparing' },
  { key: 'READY', label: '3. Ready for Pickup' },
  { key: 'COMPLETED', label: '4. Completed' },
];
const ALL_SAMPLE_ITEMS = Object.values(SAMPLE_TEMPLATES).flat();

function getProductImage(product) {
  if (product.imageUrl) return product.imageUrl;
  const match = ALL_SAMPLE_ITEMS.find(
    (item) => item.name.toLowerCase() === (product.name || '').toLowerCase()
  );
  return match ? match.imageUrl : null;
}

function getHeroMeta(catKey) {
  if (catKey === 'STATIONERY') {
    return {
      titleStart: 'Stationery',
      titleAccent: 'Essentials',
      sub: 'Notebooks, pens, files, markers, and more at your campus store.',
      cover: '/cat-stationery.jpg',
    };
  }
  if (catKey === 'XEROX') {
    return {
      titleStart: 'Xerox & Printing',
      titleAccent: 'Service',
      sub: 'Upload your PDF or image, customize print options, and pick up with your token.',
      cover: '/cat-xerox.jpg',
    };
  }
  if (catKey === 'OTHER') {
    return {
      titleStart: 'Campus',
      titleAccent: 'Services',
      sub: 'Explore additional campus shops and student services.',
      cover: '/cat-stationery.jpg',
    };
  }
  return {
    titleStart: 'Campus',
    titleAccent: 'Canteen',
    sub: 'Pre-order your favorite meals and skip the queue.',
    cover: '/cat-canteen.jpg',
  };
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [navTab, setNavTab] = useState('HOME');
  const [category, setCategory] = useState('CANTEEN');
  const [searchQuery, setSearchQuery] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');
  const [globalResults, setGlobalResults] = useState([]);
  const [stockFilter, setStockFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('DEFAULT');

  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [favourites, setFavourites] = useState({
    vendorIds: [],
    productIds: [],
    vendors: [],
    products: [],
  });

  const [cart, setCart] = useState({ vendorId: null, vendorName: '', vendorCategories: [], items: [] });
  const [specialNote, setSpecialNote] = useState('');

  const [xerox, setXerox] = useState({
    productId: '',
    fileName: '',
    fileType: '',
    fileData: '',
    fileSizeLabel: '',
    pageMode: 'ALL',
    pageStart: 1,
    pageEnd: 10,
    copies: 1,
    colorMode: 'Normal Xerox (Black & White)',
    paperSize: 'A4 (210 × 297 mm)',
    paperType: 'Normal (70 GSM)',
    sides: 'Single-Sided',
    binding: 'No Binding',
    finishing: [],
  });

  const [payModalOrder, setPayModalOrder] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('ONLINE_UPI');
  const [paymentReference, setPaymentReference] = useState('');

  const [complaintVendor, setComplaintVendor] = useState(null);
  const [complaintOrderId, setComplaintOrderId] = useState('');
  const [complaintSubject, setComplaintSubject] = useState('');
  const [complaintMessage, setComplaintMessage] = useState('');

  const [reviewsModalVendor, setReviewsModalVendor] = useState(null);
  const [rateOrderTarget, setRateOrderTarget] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  const [orderFilter, setOrderFilter] = useState('ALL');
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [latestOrder, setLatestOrder] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadVendorProducts = async (vendor) => {
    if (!vendor) {
      setProducts([]);
      return;
    }
    try {
      const data = await campusqApi.getVendorProductsForStudent(vendor.vendorId);
      const list = data || [];
      setProducts(list);
      if (list.length > 0) {
        setXerox((prev) => ({
          ...prev,
          productId:
            prev.productId && list.some((p) => String(p.id) === String(prev.productId))
              ? prev.productId
              : String(list[0].id),
        }));
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const loadVendorsForCategory = async (activeCat = category, query = '') => {
    setLoading(true);
    try {
      const catParam = activeCat === 'ALL' ? null : activeCat;
      const vendData = await campusqApi.browseVendors(catParam, query);
      const list = vendData || [];
      setVendors(list);

      if (list.length > 0) {
        const keep = selectedVendor && list.find((v) => v.vendorId === selectedVendor.vendorId);
        const nextVendor = keep || list[0];
        setSelectedVendor(nextVendor);
        await loadVendorProducts(nextVendor);
      } else {
        setSelectedVendor(null);
        if (query.trim()) {
          const prodData = await campusqApi.getAllCollegeProducts(query.trim());
          setProducts(prodData || []);
        } else {
          setProducts([]);
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = async (silent = false) => {
    try {
      const data = await campusqApi.getMyOrders();
      setOrders(data || []);
      if (latestOrder) {
        const refreshedLatest = (data || []).find((o) => o.orderId === latestOrder.orderId);
        if (refreshedLatest) setLatestOrder(refreshedLatest);
      }
    } catch (err) {
      if (!silent) showToast(err.message, 'error');
    }
  };

  const loadComplaints = async () => {
    try {
      const data = await campusqApi.getMyComplaints();
      setComplaints(data || []);
    } catch {
      // Ignore
    }
  };

  const loadNotifications = async () => {
    try {
      const data = await campusqApi.getNotifications();
      setNotifications(data || []);
    } catch {
      // Ignore
    }
  };

  const loadFavourites = async () => {
    try {
      const data = await campusqApi.getFavourites();
      if (data) setFavourites(data);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    loadVendorsForCategory(category, '');
  }, [category]);

  useEffect(() => {
    loadOrders();
    loadComplaints();
    loadNotifications();
    loadFavourites();
    const timer = setInterval(() => {
      if (!document.hidden) loadOrders(true);
    }, 25000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const q = globalSearch.trim();
    if (!q) {
      setGlobalResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await campusqApi.getAllCollegeProducts(q);
        setGlobalResults(res || []);
      } catch {
        setGlobalResults([]);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [globalSearch]);

  const handleSelectVendor = async (vendor) => {
    setSelectedVendor(vendor);
    await loadVendorProducts(vendor);
  };

  const handleToggleFavVendor = async (vendorId) => {
    try {
      const res = await campusqApi.toggleVendorFavourite(vendorId);
      showToast(res.favourited ? 'Added shop to favourites.' : 'Removed shop from favourites.', 'info');
      loadFavourites();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleFavProduct = async (productId) => {
    try {
      const res = await campusqApi.toggleProductFavourite(productId);
      showToast(res.favourited ? 'Saved item to favourites.' : 'Removed item from favourites.', 'info');
      loadFavourites();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const applyCartAddition = (product, delta) => {
    const vendorCats =
      selectedVendor?.vendorId === product.vendorId
        ? selectedVendor.categories || []
        : vendors.find((v) => v.vendorId === product.vendorId)?.categories || [];

    setCart((prev) => {
      const existing = prev.items.find((i) => i.product.id === product.id);
      let nextItems;
      if (existing) {
        const nextQty = existing.quantity + delta;
        if (product.stockQuantity !== null && nextQty > product.stockQuantity) {
          showToast(`Only ${product.stockQuantity} left in stock for ${product.name}.`, 'error');
          return prev;
        }
        nextItems =
          nextQty <= 0
            ? prev.items.filter((i) => i.product.id !== product.id)
            : prev.items.map((i) =>
                i.product.id === product.id ? { ...i, quantity: nextQty } : i
              );
      } else if (delta > 0) {
        if (product.stockQuantity !== null && product.stockQuantity < delta) {
          showToast(`${product.name} is out of stock.`, 'error');
          return prev;
        }
        nextItems = [...prev.items, { product, quantity: delta }];
      } else {
        nextItems = prev.items;
      }

      return {
        vendorId: nextItems.length > 0 ? product.vendorId : null,
        vendorName: nextItems.length > 0 ? product.vendorName : '',
        vendorCategories: nextItems.length > 0 ? vendorCats : [],
        items: nextItems,
      };
    });
  };

  const updateCartQty = (product, delta) => {
    if (cart.vendorId && cart.vendorId !== product.vendorId && cart.items.length > 0 && delta > 0) {
      setConfirmState({
        title: 'Switch Cart Shop?',
        message: `Your cart has items from ${cart.vendorName}. Clear cart and start an order from ${product.vendorName}?`,
        confirmLabel: 'Switch Shop',
        variant: 'primary',
        onConfirm: () => {
          setConfirmState(null);
          setCart({
            vendorId: product.vendorId,
            vendorName: product.vendorName,
            vendorCategories: [],
            items: [{ product, quantity: delta }],
          });
        },
      });
      return;
    }
    applyCartAddition(product, delta);
  };

  const getCartQty = (productId) =>
    cart.items.find((i) => i.product.id === productId)?.quantity || 0;

  const cartItemCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotal = cart.items.reduce(
    (sum, item) => sum + Number(item.product.price) * item.quantity,
    0
  );

  const handleXeroxFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToBase64DataUrl(file);
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
      setXerox((prev) => ({
        ...prev,
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        fileData: dataUrl,
        fileSizeLabel: sizeLabel,
      }));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleXeroxFinishing = (label) => {
    setXerox((prev) => {
      const exists = prev.finishing.includes(label);
      return {
        ...prev,
        finishing: exists
          ? prev.finishing.filter((f) => f !== label)
          : [...prev.finishing, label],
      };
    });
  };

  const handlePlaceCartOrder = async (e) => {
    e.preventDefault();
    if (!cart.vendorId || cart.items.length === 0) return;

    try {
      const created = await campusqApi.placeOrder({
        vendorId: cart.vendorId,
        items: cart.items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        specialNote: specialNote.trim() || null,
      });
      setLatestOrder(created);
      showToast(
        `Order placed! Token #${created.tokenNumber} generated for ${created.vendorName}.`,
        'success'
      );
      setCart({ vendorId: null, vendorName: '', vendorCategories: [], items: [] });
      setSpecialNote('');
      await loadOrders(true);
      if (selectedVendor) await loadVendorProducts(selectedVendor);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePlaceXeroxOrder = async (e) => {
    e.preventDefault();
    if (!selectedVendor) {
      showToast('No open Xerox shop selected.', 'error');
      return;
    }
    const chosenProduct =
      products.find((p) => String(p.id) === String(xerox.productId)) || products[0];
    if (!chosenProduct) {
      showToast('This Xerox shop has no printing service item listed yet.', 'error');
      return;
    }

    const rangeLabel =
      xerox.pageMode === 'ALL' ? 'All Pages' : `Pages ${xerox.pageStart}–${xerox.pageEnd}`;
    const finishLabel = xerox.finishing.length > 0 ? xerox.finishing.join(', ') : 'None';
    const xeroxSummary = `${rangeLabel} | Copies: ${xerox.copies} | ${xerox.colorMode} | ${xerox.paperSize} | ${xerox.paperType} | ${xerox.sides} | Binding: ${xerox.binding} | Finishing: ${finishLabel}`;

    try {
      const created = await campusqApi.placeOrder({
        vendorId: selectedVendor.vendorId,
        items: [{ productId: chosenProduct.id, quantity: Math.max(1, Number(xerox.copies) || 1) }],
        specialNote: specialNote.trim() || null,
        xeroxFileName: xerox.fileName || null,
        xeroxFileType: xerox.fileType || null,
        xeroxFileData: xerox.fileData || null,
        xeroxConfig: xeroxSummary,
      });
      setLatestOrder(created);
      showToast(
        `Xerox order placed! Token #${created.tokenNumber} sent to ${created.vendorName}.`,
        'success'
      );
      setSpecialNote('');
      setXerox((prev) => ({
        ...prev,
        fileName: '',
        fileType: '',
        fileData: '',
        fileSizeLabel: '',
        copies: 1,
      }));
      await loadOrders(true);
      setNavTab('ORDERS');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (!payModalOrder) return;
    try {
      const updated = await campusqApi.submitOrderPayment(payModalOrder.orderId, {
        paymentMethod,
        paymentReference: paymentMethod === 'ONLINE_UPI' ? paymentReference : null,
      });
      showToast(
        `Payment details sent for Token #${updated.tokenNumber}. Vendor will confirm shortly.`,
        'success'
      );
      setPayModalOrder(null);
      setPaymentReference('');
      loadOrders(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCompleteOrder = async (orderId) => {
    try {
      const done = await campusqApi.completeOrderByStudent(orderId);
      showToast(`Order #${done.orderId} (Token #${done.tokenNumber}) marked COMPLETED!`, 'success');
      loadOrders(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleClearHistory = () => {
    const historyCount = orders.filter(
      (o) => o.status === 'COMPLETED' || o.status === 'CANCELLED'
    ).length;
    if (historyCount === 0) return;

    setConfirmState({
      title: 'Clear Order History',
      message: `Clear ${historyCount} completed/cancelled order(s) from My Orders? Active orders will stay visible.`,
      confirmLabel: 'Clear History',
      onConfirm: async () => {
        setConfirmState(null);
        try {
          const res = await campusqApi.clearMyOrderHistory();
          showToast(res.message || 'Order history cleared.', 'success');
          loadOrders(true);
        } catch (err) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  const handleReorder = async (order) => {
    try {
      const vendorProducts = await campusqApi.getVendorProductsForStudent(order.vendorId);
      const nextItems = [];
      const skipped = [];

      for (const item of order.items || []) {
        const match = (vendorProducts || []).find(
          (p) =>
            (item.productId && p.id === item.productId) ||
            (p.name || '').toLowerCase() === (item.productName || '').toLowerCase()
        );
        if (!match || !match.available) {
          skipped.push(item.productName);
          continue;
        }
        if (match.stockQuantity !== null && match.stockQuantity <= 0) {
          skipped.push(`${item.productName} (out of stock)`);
          continue;
        }
        const qty =
          match.stockQuantity !== null
            ? Math.min(item.quantity, match.stockQuantity)
            : item.quantity;
        nextItems.push({ product: match, quantity: qty });
      }

      if (nextItems.length === 0) {
        showToast(`None of the items from Order #${order.orderId} are currently available.`, 'error');
        return;
      }

      setCart({
        vendorId: order.vendorId,
        vendorName: order.vendorName,
        vendorCategories: [],
        items: nextItems,
      });
      setNavTab('HOME');
      showToast(
        `Loaded ${nextItems.length} item(s) from ${order.vendorName} into your cart.` +
          (skipped.length > 0 ? ` Skipped: ${skipped.join(', ')}.` : ''),
        'success'
      );
      setTimeout(() => {
        document.getElementById('student-cart-panel')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      showToast(err.message || 'Unable to reorder from this vendor right now.', 'error');
    }
  };

  const handleCancelOrder = (orderId) => {
    setConfirmState({
      title: 'Cancel Order',
      message: 'Cancel this order and restore product stock?',
      confirmLabel: 'Cancel Order',
      onConfirm: async () => {
        setConfirmState(null);
        try {
          const cancelled = await campusqApi.cancelOrder(orderId);
          showToast(`Order #${cancelled.orderId} cancelled and stock restored.`, 'success');
          loadOrders(true);
        } catch (err) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    if (!complaintVendor) return;
    try {
      await campusqApi.submitComplaint({
        vendorId: complaintVendor.vendorId,
        orderId: complaintOrderId ? Number(complaintOrderId) : null,
        subject: complaintSubject,
        message: complaintMessage,
      });
      showToast(`Complaint sent to College Admin regarding ${complaintVendor.shopName}.`, 'success');
      setComplaintVendor(null);
      setComplaintOrderId('');
      setComplaintSubject('');
      setComplaintMessage('');
      loadComplaints();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filteredProducts = useMemo(() => {
    let list = globalSearch.trim() ? [...globalResults] : [...products];
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          (p.name || '').toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.vendorName || '').toLowerCase().includes(q)
      );
    }
    if (stockFilter === 'IN_STOCK') {
      list = list.filter((p) => p.stockQuantity === null || p.stockQuantity > 0);
    }
    if (sortBy === 'PRICE_ASC') {
      list.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'PRICE_DESC') {
      list.sort((a, b) => Number(b.price) - Number(a.price));
    }
    return list;
  }, [products, globalResults, globalSearch, searchQuery, stockFilter, sortBy]);

  const activeOrdersCount = orders.filter(
    (o) => !['COMPLETED', 'CANCELLED'].includes(o.status)
  ).length;
  const unreadNotifsCount = notifications.filter((n) => !n.read).length;

  const navItems = [
    { key: 'HOME', icon: <HomeIcon size={17} />, label: 'Browse' },
    { key: 'ORDERS', icon: <BagIcon size={17} />, label: 'My Orders', badge: activeOrdersCount },
    { key: 'FAVOURITES', icon: <HeartIcon size={17} />, label: 'Favourites', badge: favourites.vendorIds.length + favourites.productIds.length },
    { key: 'CART', icon: <CartIcon size={17} />, label: 'Cart', badge: cartItemCount },
    { key: 'NOTIFICATIONS', icon: <BellIcon size={17} />, label: 'Alerts', badge: unreadNotifsCount },
    { key: 'COMPLAINTS', icon: <MessageIcon size={17} />, label: 'Support', badge: complaints.length },
    { key: 'PROFILE', icon: <UserIcon size={17} />, label: 'Profile' },
  ];

  const heroMeta = getHeroMeta(category);
  const heroBg = selectedVendor?.shopImage || heroMeta.cover;
  const firstName = (user?.fullName || 'Student').split(' ')[0];
  const selectedXeroxProduct =
    products.find((p) => String(p.id) === String(xerox.productId)) || products[0];
  const estimatedXeroxTotal = selectedXeroxProduct
    ? Number(selectedXeroxProduct.price) * Math.max(1, Number(xerox.copies) || 1)
    : 0;

  return (
    <DashboardShell
      navItems={navItems}
      activeKey={navTab}
      onSelectNav={(k) => {
        if (k === 'CART') {
          setNavTab('HOME');
          setTimeout(() => {
            document.getElementById('student-cart-panel')?.scrollIntoView({ behavior: 'smooth' });
          }, 80);
          return;
        }
        setNavTab(k);
        if (k === 'ORDERS') loadOrders(true);
        if (k === 'NOTIFICATIONS') loadNotifications();
        if (k === 'COMPLAINTS') loadComplaints();
        if (k === 'FAVOURITES') loadFavourites();
      }}
      greeting={`Welcome back, ${firstName}`}
      subtitle="Pre-order from campus canteen, stationery, or xerox shops."
      roleLabel={user?.role === 'STAFF' ? 'Staff Priority' : 'Student Portal'}
      globalSearchProps={{
        placeholder: 'Search all campus shops & items...',
        value: globalSearch,
        onChange: (val) => {
          setGlobalSearch(val);
          if (navTab !== 'HOME' && val.trim()) setNavTab('HOME');
        },
      }}
      extraHeaderSlot={
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            loadVendorsForCategory(category, '');
            loadOrders(true);
            loadFavourites();
          }}
        >
          <RefreshIcon size={14} />
          <span>Refresh</span>
        </button>
      }
    >
      {user?.staffStatusNotice && (
        <div className="alert alert-warning">{user.staffStatusNotice}</div>
      )}

      {latestOrder && navTab === 'HOME' && !['COMPLETED', 'CANCELLED'].includes(latestOrder.status) && (
        <div
          className="card"
          style={{
            marginBottom: 16,
            borderColor: 'var(--primary-border)',
            background: 'var(--primary-soft)',
          }}
        >
          <div className="row-between">
            <div className="row-gap">
              <div className="token-box" style={{ background: 'var(--surface)' }}>
                <span className="token-label">Live Token</span>
                <span className="token-num">#{latestOrder.tokenNumber}</span>
              </div>
              <div>
                <div style={{ fontWeight: 800 }}>
                  {latestOrder.vendorName} • ₹{Number(latestOrder.totalAmount).toFixed(2)}
                </div>
                <div className="muted">
                  Status: <StatusBadge status={latestOrder.status} />
                  {latestOrder.pickupCode && latestOrder.status === 'READY'
                    ? ` • Pickup Pass: ${latestOrder.pickupCode}`
                    : ''}
                </div>
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setNavTab('ORDERS')}>
              Track &amp; Pay
            </button>
          </div>
        </div>
      )}

      {navTab === 'HOME' && (
        <>
          <div className="cat-pills-row">
            {CATEGORY_TABS.map((cat) => (
              <button
                key={cat.key}
                type="button"
                className={`cat-pill-btn ${category === cat.key ? 'active' : ''}`}
                onClick={() => {
                  setCategory(cat.key);
                  setSearchQuery('');
                  setGlobalSearch('');
                }}
              >
                {cat.icon}
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          <section className="hero-banner-v3">
            <img src={heroBg} alt={heroMeta.titleStart} className="hero-banner-bg" />
            <div className="hero-banner-overlay" />
            <div className="hero-banner-body">
              <h2>
                {heroMeta.titleStart} <span>{heroMeta.titleAccent}</span>
              </h2>
              <p>{heroMeta.sub}</p>

              <div className="row-gap">
                {vendors.length > 0 ? (
                  <select
                    className="hero-shop-select"
                    value={selectedVendor?.vendorId || ''}
                    onChange={(e) => {
                      const found = vendors.find((v) => String(v.vendorId) === e.target.value);
                      if (found) handleSelectVendor(found);
                    }}
                  >
                    {vendors.map((v) => (
                      <option key={v.vendorId} value={v.vendorId}>
                        {v.shopName} ({v.location})
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="hero-shop-select">No open shops in this category</span>
                )}

                {selectedVendor && (
                  <>
                    <button
                      type="button"
                      className="hero-shop-select"
                      onClick={() => setReviewsModalVendor(selectedVendor)}
                    >
                      <StarIcon size={14} filled />
                      <span>
                        {selectedVendor.reviewCount > 0
                          ? `${selectedVendor.averageRating} (${selectedVendor.reviewCount})`
                          : 'Reviews'}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="hero-shop-select"
                      onClick={() => handleToggleFavVendor(selectedVendor.vendorId)}
                    >
                      <HeartIcon
                        size={14}
                        filled={favourites.vendorIds.includes(selectedVendor.vendorId)}
                      />
                      <span>
                        {favourites.vendorIds.includes(selectedVendor.vendorId)
                          ? 'Saved'
                          : 'Save Shop'}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="hero-shop-select"
                      onClick={() => setComplaintVendor(selectedVendor)}
                    >
                      <AlertIcon size={14} />
                      <span>Report Issue</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </section>

          {vendors.length > 1 && !globalSearch.trim() && (
            <div className="shop-chip-strip">
              {vendors.map((v) => (
                <button
                  key={v.vendorId}
                  type="button"
                  className={`shop-chip ${selectedVendor?.vendorId === v.vendorId ? 'active' : ''}`}
                  onClick={() => handleSelectVendor(v)}
                >
                  <div className="row-between" style={{ gap: 10 }}>
                    <strong style={{ fontSize: '0.88rem' }}>{v.shopName}</strong>
                    {v.reviewCount > 0 && (
                      <span className="star-row" style={{ fontSize: '0.76rem' }}>
                        <StarIcon size={12} filled />
                        {v.averageRating}
                      </span>
                    )}
                  </div>
                  <div className="muted row-gap" style={{ fontSize: '0.74rem', gap: 6, marginTop: 3 }}>
                    <MapPinIcon size={12} />
                    <span>{v.location}</span>
                    <span>• ~{v.estimatedWaitMinutes || 10}m wait</span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {category === 'XEROX' && !globalSearch.trim() ? (
            loading ? (
              <div className="card">
                <div className="skeleton-line" style={{ width: '50%', height: 140 }} />
              </div>
            ) : !selectedVendor ? (
              <div className="empty-state">
                No open Xerox &amp; Printing vendor found in your college yet.
              </div>
            ) : (
              <form className="xerox-studio-grid" onSubmit={handlePlaceXeroxOrder}>
                <div className="card">
                  <h3 style={{ marginTop: 0 }}>Upload Your Document</h3>
                  <label className="dropzone-box">
                    <UploadIcon size={28} />
                    <strong>Click to upload PDF or Image</strong>
                    <span className="muted">PDF, PNG, JPG allowed (max 2 MB)</span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      style={{ display: 'none' }}
                      onChange={handleXeroxFile}
                    />
                  </label>

                  {xerox.fileName && (
                    <div
                      className="row-between"
                      style={{
                        marginTop: 12,
                        padding: '10px 12px',
                        borderRadius: 12,
                        border: '1px solid var(--border)',
                        background: 'var(--surface-muted)',
                      }}
                    >
                      <div className="row-gap" style={{ gap: 8 }}>
                        <FileTextIcon size={18} />
                        <div>
                          <strong style={{ fontSize: '0.9rem' }}>{xerox.fileName}</strong>
                          <div className="muted" style={{ fontSize: '0.78rem' }}>
                            {xerox.fileSizeLabel}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() =>
                          setXerox((prev) => ({
                            ...prev,
                            fileName: '',
                            fileType: '',
                            fileData: '',
                            fileSizeLabel: '',
                          }))
                        }
                        aria-label="Remove file"
                      >
                        <CloseIcon size={14} />
                      </button>
                    </div>
                  )}

                  <div className="form-group" style={{ marginTop: 14, marginBottom: 0 }}>
                    <label>Document Description / Instructions</label>
                    <textarea
                      className="textarea"
                      rows={3}
                      placeholder="e.g. DBMS Unit 3 notes — staple top-left, urgent before 1 PM..."
                      value={specialNote}
                      onChange={(e) => setSpecialNote(e.target.value)}
                    />
                  </div>
                </div>

                <div className="card">
                  <h3 style={{ marginTop: 0 }}>Customize Your Xerox / Print</h3>

                  <div className="form-group">
                    <label>Print Service Item ({selectedVendor.shopName})</label>
                    {products.length === 0 ? (
                      <div className="alert alert-warning">
                        This vendor hasn&apos;t added Xerox service items yet.
                      </div>
                    ) : (
                      <select
                        className="select"
                        value={xerox.productId}
                        onChange={(e) => setXerox({ ...xerox, productId: e.target.value })}
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} — ₹{Number(p.price).toFixed(2)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid-2" style={{ gap: 12, marginBottom: 12 }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Page Range</label>
                      <div className="row-gap">
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            xerox.pageMode === 'ALL' ? 'btn-primary' : 'btn-outline'
                          }`}
                          onClick={() => setXerox({ ...xerox, pageMode: 'ALL' })}
                        >
                          All Pages
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            xerox.pageMode === 'CUSTOM' ? 'btn-primary' : 'btn-outline'
                          }`}
                          onClick={() => setXerox({ ...xerox, pageMode: 'CUSTOM' })}
                        >
                          Custom Range
                        </button>
                      </div>
                      {xerox.pageMode === 'CUSTOM' && (
                        <div className="row-gap" style={{ marginTop: 8 }}>
                          <input
                            type="number"
                            min="1"
                            className="input"
                            style={{ width: 80 }}
                            value={xerox.pageStart}
                            onChange={(e) =>
                              setXerox({ ...xerox, pageStart: Number(e.target.value) || 1 })
                            }
                          />
                          <span>to</span>
                          <input
                            type="number"
                            min="1"
                            className="input"
                            style={{ width: 80 }}
                            value={xerox.pageEnd}
                            onChange={(e) =>
                              setXerox({ ...xerox, pageEnd: Number(e.target.value) || 1 })
                            }
                          />
                        </div>
                      )}
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Copy Quantity</label>
                      <div className="qty-stepper">
                        <button
                          type="button"
                          onClick={() =>
                            setXerox((p) => ({ ...p, copies: Math.max(1, p.copies - 1) }))
                          }
                        >
                          −
                        </button>
                        <strong>{xerox.copies}</strong>
                        <button
                          type="button"
                          onClick={() => setXerox((p) => ({ ...p, copies: p.copies + 1 }))}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Print Type</label>
                    <div className="option-card-grid">
                      {['Normal Xerox (Black & White)', 'Color Xerox'].map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          className={`option-pill ${xerox.colorMode === mode ? 'active' : ''}`}
                          onClick={() => setXerox({ ...xerox, colorMode: mode })}
                        >
                          <strong>{mode}</strong>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid-2" style={{ gap: 12, marginBottom: 12 }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Paper Size</label>
                      <select
                        className="select"
                        value={xerox.paperSize}
                        onChange={(e) => setXerox({ ...xerox, paperSize: e.target.value })}
                      >
                        <option>A4 (210 × 297 mm)</option>
                        <option>A3 (297 × 420 mm)</option>
                      </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Paper Type</label>
                      <select
                        className="select"
                        value={xerox.paperType}
                        onChange={(e) => setXerox({ ...xerox, paperType: e.target.value })}
                      >
                        <option>Normal (70 GSM)</option>
                        <option>Bond Paper (100 GSM)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid-2" style={{ gap: 12, marginBottom: 12 }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Print Side</label>
                      <div className="option-card-grid">
                        {['Single-Sided', 'Double-Sided'].map((s) => (
                          <button
                            key={s}
                            type="button"
                            className={`option-pill ${xerox.sides === s ? 'active' : ''}`}
                            onClick={() => setXerox({ ...xerox, sides: s })}
                          >
                            <strong>{s}</strong>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Binding</label>
                      <select
                        className="select"
                        value={xerox.binding}
                        onChange={(e) => setXerox({ ...xerox, binding: e.target.value })}
                      >
                        <option>No Binding</option>
                        <option>Staple (Top Left)</option>
                        <option>Spiral Binding</option>
                        <option>Hard Binding</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Finishing (Optional)</label>
                    <div className="row-gap">
                      {['Lamination', 'Hole Punch', 'Cut to Size'].map((fin) => (
                        <label
                          key={fin}
                          className="row-gap"
                          style={{
                            fontWeight: 600,
                            fontSize: '0.84rem',
                            border: '1px solid var(--border)',
                            padding: '6px 10px',
                            borderRadius: 8,
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={xerox.finishing.includes(fin)}
                            onChange={() => toggleXeroxFinishing(fin)}
                          />
                          {fin}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div
                    className="row-between"
                    style={{
                      background: 'var(--primary-soft)',
                      border: '1px solid var(--primary-border)',
                      borderRadius: 12,
                      padding: '12px 14px',
                      marginBottom: 14,
                    }}
                  >
                    <div>
                      <strong style={{ color: 'var(--primary)' }}>Estimated Price</strong>
                      <div className="muted" style={{ fontSize: '0.78rem' }}>
                        {xerox.copies} × ₹
                        {selectedXeroxProduct ? Number(selectedXeroxProduct.price).toFixed(2) : '0.00'}
                      </div>
                    </div>
                    <strong style={{ fontSize: '1.35rem', color: 'var(--success)' }}>
                      ₹{estimatedXeroxTotal.toFixed(2)}
                    </strong>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ width: '100%', padding: '12px 16px' }}
                    disabled={products.length === 0}
                  >
                    Place Xerox Order
                  </button>
                </div>
              </form>
            )
          ) : (
            <div className="workspace-split">
              <div>
                {globalSearch.trim() && (
                  <div className="alert alert-success row-between" style={{ marginBottom: 12 }}>
                    <span>
                      Showing cross-campus search results for <strong>&ldquo;{globalSearch}&rdquo;</strong>
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setGlobalSearch('')}
                    >
                      Clear Global Search
                    </button>
                  </div>
                )}

                <div className="shop-toolbar">
                  <input
                    className="search-input"
                    placeholder={`Filter ${globalSearch.trim() ? 'results' : category.toLowerCase()} items...`}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <select
                    className="select"
                    style={{ width: 'auto' }}
                    value={stockFilter}
                    onChange={(e) => setStockFilter(e.target.value)}
                  >
                    <option value="ALL">Availability: All</option>
                    <option value="IN_STOCK">In Stock Only</option>
                  </select>
                  <select
                    className="select"
                    style={{ width: 'auto' }}
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="DEFAULT">Sort: Popular</option>
                    <option value="PRICE_ASC">Price: Low to High</option>
                    <option value="PRICE_DESC">Price: High to Low</option>
                  </select>
                </div>

                {loading ? (
                  <div className="grid-products-v3">
                    {[1, 2, 3, 4].map((k) => (
                      <div key={k} className="card">
                        <div className="skeleton-line" style={{ width: '100%', height: 110, marginBottom: 10 }} />
                        <div className="skeleton-line" style={{ width: '70%' }} />
                      </div>
                    ))}
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="empty-state">
                    No matching products available right now.
                  </div>
                ) : (
                  <div className="grid-products-v3">
                    {filteredProducts.map((p) => {
                      const qty = getCartQty(p.id);
                      const outOfStock = p.stockQuantity !== null && p.stockQuantity <= 0;
                      const lowStock =
                        p.stockQuantity !== null && p.stockQuantity > 0 && p.stockQuantity <= 8;
                      const isFav = favourites.productIds.includes(p.id);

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
                            <button
                              type="button"
                              className={`fav-floating-btn ${isFav ? 'active' : ''}`}
                              onClick={() => handleToggleFavProduct(p.id)}
                              title={isFav ? 'Remove from favourites' : 'Save to favourites'}
                              aria-label="Toggle product favourite"
                            >
                              <HeartIcon size={15} filled={isFav} />
                            </button>
                          </div>

                          <div className="product-body-v3">
                            <div>
                              <strong style={{ fontSize: '0.96rem', display: 'block' }}>
                                {p.name}
                              </strong>
                              {globalSearch.trim() && (
                                <div className="muted" style={{ fontSize: '0.74rem' }}>
                                  {p.vendorName}
                                </div>
                              )}
                              {p.description && (
                                <p
                                  className="muted"
                                  style={{ margin: '3px 0 6px', fontSize: '0.78rem' }}
                                >
                                  {p.description}
                                </p>
                              )}
                              <span
                                className={`badge ${
                                  outOfStock
                                    ? 'badge-danger'
                                    : lowStock
                                    ? 'badge-warning'
                                    : p.stockQuantity === null
                                    ? 'badge-info'
                                    : 'badge-success'
                                }`}
                              >
                                {p.stockQuantity === null
                                  ? 'Service'
                                  : outOfStock
                                  ? 'Out of Stock'
                                  : lowStock
                                  ? `Low Stock (${p.stockQuantity})`
                                  : `In Stock (${p.stockQuantity})`}
                              </span>
                            </div>

                            <div className="row-between" style={{ paddingTop: 4 }}>
                              <strong style={{ fontSize: '1.05rem', color: 'var(--text)' }}>
                                ₹{Number(p.price).toFixed(0)}
                              </strong>

                              {qty === 0 ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={outOfStock}
                                  onClick={() => updateCartQty(p, 1)}
                                >
                                  + Add
                                </button>
                              ) : (
                                <div className="qty-stepper">
                                  <button type="button" onClick={() => updateCartQty(p, -1)}>
                                    −
                                  </button>
                                  <strong>{qty}</strong>
                                  <button
                                    type="button"
                                    disabled={p.stockQuantity !== null && qty >= p.stockQuantity}
                                    onClick={() => updateCartQty(p, 1)}
                                  >
                                    +
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <aside id="student-cart-panel" className="sticky-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="card">
                  <div className="row-between" style={{ marginBottom: 12 }}>
                    <h3 className="row-gap" style={{ margin: 0, gap: 7 }}>
                      <CartIcon size={18} />
                      <span>Your Cart ({cartItemCount})</span>
                    </h3>
                    {cartItemCount > 0 && (
                      <button
                        type="button"
                        className="admin-subtle-link"
                        style={{ color: 'var(--primary)' }}
                        onClick={() =>
                          setCart({ vendorId: null, vendorName: '', vendorCategories: [], items: [] })
                        }
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {cart.items.length === 0 ? (
                    <p className="muted" style={{ margin: '10px 0' }}>
                      Add items from the menu to build your campus order.
                    </p>
                  ) : (
                    <form onSubmit={handlePlaceCartOrder}>
                      <div className="muted" style={{ fontSize: '0.8rem', marginBottom: 10 }}>
                        Shop: <strong>{cart.vendorName}</strong>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                        {cart.items.map(({ product, quantity }) => (
                          <div
                            key={product.id}
                            className="row-between"
                            style={{
                              paddingBottom: 8,
                              borderBottom: '1px solid var(--border)',
                            }}
                          >
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                                {product.name}
                              </div>
                              <div className="muted" style={{ fontSize: '0.78rem' }}>
                                ₹{Number(product.price).toFixed(0)} × {quantity}
                              </div>
                            </div>
                            <div className="qty-stepper">
                              <button type="button" onClick={() => updateCartQty(product, -1)}>
                                −
                              </button>
                              <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                                {quantity}
                              </span>
                              <button
                                type="button"
                                disabled={
                                  product.stockQuantity !== null &&
                                  quantity >= product.stockQuantity
                                }
                                onClick={() => updateCartQty(product, 1)}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="form-group">
                        <label>Special Instructions (Optional)</label>
                        <input
                          className="input"
                          placeholder="e.g. Less spicy, pack separately..."
                          value={specialNote}
                          onChange={(e) => setSpecialNote(e.target.value)}
                        />
                      </div>

                      <div
                        className="row-between"
                        style={{
                          background: 'var(--primary-soft)',
                          borderRadius: 10,
                          padding: '10px 12px',
                          marginBottom: 12,
                          fontWeight: 800,
                        }}
                      >
                        <span>Total</span>
                        <span style={{ fontSize: '1.15rem', color: 'var(--success)' }}>
                          ₹{cartTotal.toFixed(2)}
                        </span>
                      </div>

                      <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: '100%', padding: '11px 16px' }}
                      >
                        Place Order
                      </button>
                    </form>
                  )}
                </div>

                {selectedVendor && (
                  <div
                    className="card"
                    style={{
                      background: 'var(--primary-soft)',
                      borderColor: 'var(--primary-border)',
                    }}
                  >
                    <div className="eyebrow-label">Pickup Counter</div>
                    <div style={{ fontWeight: 800, marginTop: 2 }}>{selectedVendor.shopName}</div>
                    <div className="muted" style={{ fontSize: '0.8rem' }}>
                      {selectedVendor.location} • {selectedVendor.activeOrderCount || 0} active order(s) in queue
                    </div>
                    <div className="row-gap" style={{ fontSize: '0.84rem', color: 'var(--primary)', fontWeight: 700, marginTop: 8, gap: 6 }}>
                      <ClockIcon size={15} />
                      <span>Est. Queue Wait: ~{selectedVendor.estimatedWaitMinutes || 10} mins</span>
                    </div>
                  </div>
                )}
              </aside>
            </div>
          )}
        </>
      )}

      {navTab === 'FAVOURITES' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <section className="card">
            <h3 style={{ marginTop: 0 }}>Favourite Campus Shops ({favourites.vendors.length})</h3>
            {favourites.vendors.length === 0 ? (
              <div className="empty-state">
                Save your favourite campus shops from the Browse tab for quick access.
              </div>
            ) : (
              <div className="grid-3">
                {favourites.vendors.map((v) => (
                  <div key={v.vendorId} className="card" style={{ background: 'var(--surface-muted)' }}>
                    <div className="row-between" style={{ marginBottom: 6 }}>
                      <strong>{v.shopName}</strong>
                      <span className={`badge ${v.available ? 'badge-success' : 'badge-muted'}`}>
                        {v.available ? 'OPEN' : 'CLOSED'}
                      </span>
                    </div>
                    <div className="muted" style={{ fontSize: '0.82rem', marginBottom: 10 }}>
                      {v.location} • ~{v.estimatedWaitMinutes || 10} mins
                    </div>
                    <div className="row-gap">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!v.available}
                        onClick={() => {
                          setCategory('ALL');
                          setSelectedVendor(v);
                          loadVendorProducts(v);
                          setNavTab('HOME');
                        }}
                      >
                        Open Shop
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleToggleFavVendor(v.vendorId)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <h3 style={{ marginTop: 0 }}>Saved Menu Items ({favourites.products.length})</h3>
            {favourites.products.length === 0 ? (
              <div className="empty-state">
                Tap the heart icon on any menu item to save it here for instant reordering.
              </div>
            ) : (
              <div className="grid-products-v3">
                {favourites.products.map((p) => (
                  <div key={p.id} className="product-card-v3">
                    {getProductImage(p) && (
                      <img src={getProductImage(p)} alt={p.name} className="product-img-v3" />
                    )}
                    <div className="product-body-v3">
                      <div>
                        <strong>{p.name}</strong>
                        <div className="muted" style={{ fontSize: '0.78rem' }}>
                          {p.vendorName}
                        </div>
                      </div>
                      <div className="row-between">
                        <strong>₹{Number(p.price).toFixed(0)}</strong>
                        <div className="row-gap" style={{ gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={!p.available || (p.stockQuantity !== null && p.stockQuantity <= 0)}
                            onClick={() => {
                              updateCartQty(p, 1);
                              showToast(`Added ${p.name} to cart.`, 'success');
                            }}
                          >
                            + Add
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleToggleFavProduct(p.id)}
                          >
                            <TrashIcon size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {navTab === 'ORDERS' && (() => {
        const newOrders = orders.filter(
          (o) => !['COMPLETED', 'CANCELLED'].includes(o.status)
        );
        const previousOrders = orders.filter((o) => o.status === 'COMPLETED');
        const cancelledOrders = orders.filter((o) => o.status === 'CANCELLED');
        const visibleOrders =
          orderFilter === 'NEW'
            ? newOrders
            : orderFilter === 'PREVIOUS'
            ? previousOrders
            : orderFilter === 'CANCELLED'
            ? cancelledOrders
            : orders;
        const hasClearable = previousOrders.length + cancelledOrders.length > 0;

        return (
          <>
            <div className="row-between" style={{ marginBottom: 14 }}>
              <div className="row-gap">
                {[
                  { key: 'ALL', label: `All (${orders.length})` },
                  { key: 'NEW', label: `Active (${newOrders.length})` },
                  { key: 'PREVIOUS', label: `Completed (${previousOrders.length})` },
                  { key: 'CANCELLED', label: `Cancelled (${cancelledOrders.length})` },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    className={`btn btn-sm ${
                      orderFilter === f.key ? 'btn-primary' : 'btn-outline'
                    }`}
                    onClick={() => setOrderFilter(f.key)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ color: 'var(--danger)' }}
                disabled={!hasClearable}
                onClick={handleClearHistory}
              >
                <TrashIcon size={14} />
                <span>Clear History ({previousOrders.length + cancelledOrders.length})</span>
              </button>
            </div>

            {visibleOrders.length === 0 ? (
              <div className="empty-state">No orders in this category.</div>
            ) : (
              <div className="grid-2">
                {visibleOrders.map((order) => {
                  const currentIdx = ORDER_STEPS.findIndex((s) => s.key === order.status);
                  const readyTimeStr = order.estimatedReadyAt
                    ? new Date(order.estimatedReadyAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : null;
                  const placedStr = order.createdAt
                    ? new Date(order.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '';

                  return (
                    <div key={order.orderId} className="card">
                      <div className="row-between" style={{ marginBottom: 10 }}>
                        <div className="row-gap">
                          <div className="token-box">
                            <span className="token-label">Token</span>
                            <span className="token-num">#{order.tokenNumber}</span>
                          </div>
                          <div>
                            <div style={{ fontWeight: 700 }}>{order.vendorName}</div>
                            <div className="muted" style={{ fontSize: '0.82rem' }}>
                              Order #{order.orderId} • {order.tokenDate} {placedStr ? `at ${placedStr}` : ''}
                            </div>
                            {order.staffOrder && (
                              <span className="badge badge-staff" style={{ marginTop: 4 }}>
                                STAFF PRIORITY
                              </span>
                            )}
                          </div>
                        </div>
                        <StatusBadge status={order.status} />
                      </div>

                      {order.estimatedPrepMinutes &&
                        !['COMPLETED', 'CANCELLED'].includes(order.status) && (
                          <div
                            className="alert alert-warning row-gap"
                            style={{ padding: '7px 10px', fontSize: '0.82rem', marginBottom: 8, gap: 6 }}
                          >
                            <ClockIcon size={14} />
                            <span>
                              <strong>Est. Prep:</strong> {order.estimatedPrepMinutes} mins
                              {readyTimeStr ? ` (Ready around ${readyTimeStr})` : ''}
                            </span>
                          </div>
                        )}

                      {order.status !== 'CANCELLED' && (
                        <>
                          {order.status === 'PENDING' && (
                            <div className="muted" style={{ fontSize: '0.8rem', marginBottom: 4 }}>
                              Waiting for vendor to accept your order...
                            </div>
                          )}
                          <div className="stepper">
                            {ORDER_STEPS.map((step, idx) => (
                              <span
                                key={step.key}
                                className={`step-item ${
                                  currentIdx !== -1 && idx < currentIdx
                                    ? 'done'
                                    : idx === currentIdx
                                    ? 'current'
                                    : ''
                                }`}
                              >
                                {step.label}
                              </span>
                            ))}
                          </div>
                        </>
                      )}

                      {order.status === 'READY' && order.pickupCode && (
                        <PickupQrBadge
                          code={order.pickupCode}
                          orderId={order.orderId}
                          tokenNumber={order.tokenNumber}
                        />
                      )}

                      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, marginTop: 10 }}>
                        {(order.items || []).map((item, idx) => (
                          <div key={idx} className="row-between" style={{ fontSize: '0.9rem', marginBottom: 4 }}>
                            <span>
                              {item.productName} × {item.quantity}
                            </span>
                            <span>₹{Number(item.subtotal).toFixed(2)}</span>
                          </div>
                        ))}
                        {order.specialNote && (
                          <div className="muted" style={{ fontSize: '0.84rem', marginTop: 6 }}>
                            <strong>Note:</strong> {order.specialNote}
                          </div>
                        )}
                        {order.xeroxConfig && (
                          <div className="muted" style={{ fontSize: '0.84rem', marginTop: 4 }}>
                            <strong>Print Format:</strong> {order.xeroxConfig}{' '}
                            {order.xeroxFileName ? `(${order.xeroxFileName})` : ''}
                          </div>
                        )}
                        <div className="row-between" style={{ fontWeight: 800, marginTop: 8 }}>
                          <span>Total • Payment: {order.paymentStatus}</span>
                          <span>₹{Number(order.totalAmount).toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="row-gap" style={{ marginTop: 12 }}>
                        {(order.status === 'AWAITING_PAYMENT' ||
                          (order.status === 'READY' && order.paymentStatus !== 'PAID')) && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setPayModalOrder(order);
                              setPaymentMethod(order.vendorQrCodeImage ? 'ONLINE_UPI' : 'COD');
                            }}
                          >
                            <QrIcon size={14} />
                            <span>
                              {order.status === 'READY' ? 'Pay at Pickup (QR)' : 'Pay Now (QR / COD)'}
                            </span>
                          </button>
                        )}
                        {order.status === 'READY' && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => handleCompleteOrder(order.orderId)}
                          >
                            <CheckIcon size={14} />
                            <span>Confirm Collected</span>
                          </button>
                        )}
                        {(order.status === 'PENDING' || order.status === 'AWAITING_PAYMENT') && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleCancelOrder(order.orderId)}
                          >
                            Cancel Order
                          </button>
                        )}
                        {order.status === 'COMPLETED' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setInvoiceOrder(order)}
                            >
                              Receipt / PDF
                            </button>
                            {!order.reviewed && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => setRateOrderTarget(order)}
                              >
                                <StarIcon size={13} filled />
                                <span>Rate Order</span>
                              </button>
                            )}
                          </>
                        )}
                        {(order.status === 'COMPLETED' || order.status === 'CANCELLED') && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleReorder(order)}
                          >
                            <RefreshIcon size={13} />
                            <span>Reorder</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        );
      })()}

      {navTab === 'NOTIFICATIONS' && (
        <div className="card">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <h3 className="row-gap" style={{ margin: 0 }}>
              <BellIcon size={18} />
              <span>All Notifications</span>
            </h3>
            {unreadNotifsCount > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={async () => {
                  await campusqApi.markAllNotificationsRead();
                  loadNotifications();
                }}
              >
                Mark all as read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <div className="empty-state">No notifications yet.</div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`notif-item ${!n.read ? 'unread' : ''}`}
                onClick={async () => {
                  if (!n.read) {
                    await campusqApi.markNotificationRead(n.id);
                    loadNotifications();
                  }
                }}
              >
                <div style={{ fontWeight: 700 }}>{n.title}</div>
                <div className="muted" style={{ marginTop: 2 }}>{n.message}</div>
              </div>
            ))
          )}
        </div>
      )}

      {navTab === 'COMPLAINTS' && (
        <div>
          <div className="row-between" style={{ marginBottom: 14 }}>
            <p className="muted" style={{ margin: 0 }}>
              Report vendor issues directly to your College Admin.
            </p>
            {vendors.length > 0 && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setComplaintVendor(vendors[0])}
              >
                + New Complaint
              </button>
            )}
          </div>
          {complaints.length === 0 ? (
            <div className="empty-state">No complaints filed.</div>
          ) : (
            <div className="grid-2">
              {complaints.map((c) => (
                <div key={c.id} className="card">
                  <div className="row-between" style={{ marginBottom: 6 }}>
                    <strong>{c.subject}</strong>
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="muted" style={{ fontSize: '0.84rem', marginBottom: 6 }}>
                    Vendor: <strong>{c.vendorShopName}</strong>
                    {c.orderId ? ` • Order #${c.orderId}` : ''}
                  </div>
                  <p style={{ margin: '0 0 8px', fontSize: '0.9rem' }}>{c.message}</p>
                  {c.adminReply && (
                    <div className="alert alert-success" style={{ marginBottom: 0 }}>
                      <strong>Admin Reply:</strong> {c.adminReply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {navTab === 'PROFILE' && <ProfileSettingsPanel />}

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />

      <VendorReviewsModal
        vendor={reviewsModalVendor}
        onClose={() => setReviewsModalVendor(null)}
      />

      <RateOrderModal
        order={rateOrderTarget}
        onClose={() => setRateOrderTarget(null)}
        onSubmitted={() => loadOrders(true)}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant || 'danger'}
        onConfirm={confirmState?.onConfirm}
        onCancel={() => setConfirmState(null)}
      />

      {payModalOrder && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2 style={{ marginTop: 0 }}>
              Complete Payment — Token #{payModalOrder.tokenNumber}
            </h2>
            <p className="muted">
              {payModalOrder.vendorName} accepted your order! Total:{' '}
              <strong>₹{Number(payModalOrder.totalAmount).toFixed(2)}</strong>
            </p>

            <form onSubmit={handleSubmitPayment}>
              <div className="role-selector">
                <button
                  type="button"
                  className={`role-option ${paymentMethod === 'ONLINE_UPI' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('ONLINE_UPI')}
                >
                  <span className="role-option-title">
                    <QrIcon size={15} /> Scan Shop QR (UPI)
                  </span>
                  <span className="role-option-sub">Faster counter pickup</span>
                </button>
                <button
                  type="button"
                  className={`role-option ${paymentMethod === 'COD' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('COD')}
                >
                  <span className="role-option-title">Cash on Delivery</span>
                  <span className="role-option-sub">Pay at pickup counter</span>
                </button>
              </div>

              {paymentMethod === 'ONLINE_UPI' && (
                <div style={{ textAlign: 'center', marginBottom: 14 }}>
                  {payModalOrder.vendorQrCodeImage ? (
                    <img
                      src={payModalOrder.vendorQrCodeImage}
                      alt="Vendor UPI QR"
                      style={{
                        width: 210,
                        height: 210,
                        objectFit: 'contain',
                        border: '1px solid var(--border)',
                        borderRadius: 12,
                        padding: 6,
                        background: '#fff',
                      }}
                    />
                  ) : (
                    <div className="alert alert-warning">
                      This vendor hasn&apos;t uploaded a QR scanner image yet. You can still pay via
                      Cash on Delivery or enter a UPI reference if paid at counter.
                    </div>
                  )}
                  <div className="form-group" style={{ textAlign: 'left', marginTop: 10 }}>
                    <label>UPI Transaction / UTR Reference (Optional)</label>
                    <input
                      className="input"
                      placeholder="e.g. 432910582910"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="row-gap">
                <button type="submit" className="btn btn-primary">
                  {paymentMethod === 'ONLINE_UPI' ? 'I Have Paid Online' : 'Confirm Cash on Delivery'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setPayModalOrder(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {complaintVendor && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2 style={{ marginTop: 0 }}>Report Issue to College Admin</h2>
            <p className="muted">
              Vendor: <strong>{complaintVendor.shopName}</strong>
            </p>
            <form onSubmit={handleSubmitComplaint}>
              <div className="form-group">
                <label>Vendor</label>
                <select
                  className="select"
                  value={complaintVendor.vendorId}
                  onChange={(e) => {
                    const found = vendors.find((v) => v.vendorId === Number(e.target.value));
                    if (found) setComplaintVendor(found);
                  }}
                >
                  {vendors.map((v) => (
                    <option key={v.vendorId} value={v.vendorId}>
                      {v.shopName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Order ID (Optional)</label>
                <input
                  type="number"
                  className="input"
                  placeholder="e.g. 12"
                  value={complaintOrderId}
                  onChange={(e) => setComplaintOrderId(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Subject</label>
                <input
                  className="input"
                  placeholder="e.g. Wrong item or overcharged"
                  value={complaintSubject}
                  onChange={(e) => setComplaintSubject(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Details</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={complaintMessage}
                  onChange={(e) => setComplaintMessage(e.target.value)}
                  required
                />
              </div>
              <div className="row-gap">
                <button type="submit" className="btn btn-danger">
                  Submit Complaint
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setComplaintVendor(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
