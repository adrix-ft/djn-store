import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Product,
  Category,
  Platform,
  Condition,
  SiteConfig,
  Order,
  UserRole,
  UserRoleRecord,
  AuthUser,
} from '../types/store';
import { DEFAULT_SITE_CONFIG } from '../data/siteConfig';
import { PRODUCTS } from '../data/products';
import {
  upsertProductToDB,
  deleteProductFromDB,
  toggleProductAvailabilityInDB,
  upsertSiteConfigToDB,
  updateOrderStatusInDB,
  updateAdminCredentials,
  parseMaintenanceReturn,
  fetchAllUsers,
  updateUserRole,
  assignUserRoleByEmail,
  TradeInRequest,
  RepairRequest,
  fetchTradeInRequestsFromDB,
  updateTradeInStatusInDB,
  deleteTradeInRequestFromDB,
  fetchRepairRequestsFromDB,
  updateRepairStatusInDB,
  deleteRepairRequestFromDB,
  purgeTradeInPhotos,
  purgeRepairPhotos,
  autoPurgeExpiredOrCompletedPhotos,
} from '../lib/supabase';
import { AdminAnalytics } from './AdminAnalytics';
import {
  Package,
  Settings,
  ShoppingBag,
  Database,
  Plus,
  Search,
  Edit2,
  Trash2,
  Check,
  X,
  ExternalLink,
  LogOut,
  Save,
  Download,
  Upload,
  RefreshCw,
  Phone,
  Mail,
  Instagram,
  Tag,
  ShieldAlert,
  ArrowLeft,
  ArrowRight,
  DollarSign,
  Layers,
  Sparkles,
  Eye,
  EyeOff,
  Gamepad2,
  Disc,
  CreditCard,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  Filter,
  Copy,
  MessageSquare,
  CheckCircle2,
  Clock,
  Truck,
  Send,
  Sliders,
  KeyRound,
  User,
  Users,
  Lock,
  Menu,
  Wrench,
  Power,
  AlertTriangle,
  Calendar,
  ArrowLeftRight,
  Maximize2,
  MapPin,
  Camera,
} from 'lucide-react';

interface AdminPanelProps {
  products: Product[];
  onUpdateProducts: (newProducts: Product[]) => void;
  siteConfig: SiteConfig;
  onUpdateSiteConfig: (newConfig: SiteConfig) => void;
  orders: Order[];
  onUpdateOrders: (newOrders: Order[]) => void;
  onExit: () => void;
  onLogout: () => void;
  showToast: (msg: string) => void;
  authUser?: AuthUser | null;
}

type AdminTab =
  | 'analytics'
  | 'products'
  | 'orders'
  | 'trade_ins'
  | 'repairs'
  | 'content'
  | 'backup'
  | 'security';

type ProductNavTab =
  | 'all'
  | 'consoles'
  | 'controllers'
  | 'accessories'
  | 'ps5_games'
  | 'ps4_games'
  | 'xbox_games';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  products,
  onUpdateProducts,
  siteConfig,
  onUpdateSiteConfig,
  orders,
  onUpdateOrders,
  onExit,
  onLogout,
  showToast,
  authUser,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [activeProductTab, setActiveProductTab] = useState<ProductNavTab>('all');
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);

  // Smooth touch navigation refs
  const adminMobileRibbonRef = useRef<HTMLDivElement>(null);
  const productTabsRef = useRef<HTMLDivElement>(null);

  // Auto-center active admin tab in mobile ribbon
  useEffect(() => {
    if (adminMobileRibbonRef.current) {
      const activeEl = adminMobileRibbonRef.current.querySelector<HTMLElement>(`[data-admin-tab="${activeTab}"]`);
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [activeTab]);

  // Auto-center active category tab in catalog ribbon
  useEffect(() => {
    if (productTabsRef.current) {
      const activeEl = productTabsRef.current.querySelector<HTMLElement>(`[data-prod-tab="${activeProductTab}"]`);
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [activeProductTab]);

  // Search & Filters for Products
  const [productSearch, setProductSearch] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'name-asc'>('featured');
  const [stockFilter, setStockFilter] = useState<'all' | 'available' | 'unavailable'>('all');

  // Pagination for Products Table (20 items per page)
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Search & Filter for Orders
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');

  // Product Editor Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [modalTab, setModalTab] = useState<'basic' | 'pricing' | 'specs' | 'warranty'>('basic');

  // Delete Confirmation State
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  // Site Config Form State
  const [configForm, setConfigForm] = useState<SiteConfig>(siteConfig);

  useEffect(() => {
    setConfigForm(siteConfig);
  }, [siteConfig]);

  // Backup / Import State
  const [importJsonText, setImportJsonText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  // Blank product baseline
  const blankProduct: Product = {
    id: '',
    name: '',
    subtitle: '',
    category: 'consoles',
    platform: 'PS5',
    condition: 'Brand New Sealed',
    mrp: 4999,
    price: 3999,
    discountPercent: 20,
    rating: 4.8,
    reviewCount: 15,
    inStock: true,
    stockCount: 999,
    badge: 'NEW ARRIVAL',
    features: ['100% Genuine Certified', 'Bench tested and verified by DJN Tech'],
    description: 'High quality gaming product inspected and verified by DJN Tech.',
    inTheBox: ['Original Retail Item'],
    warranty: 'DJN Tech Store Warranty',
    themeColor: '#00439c',
    imageUrl: '',
    reviews: [],
  };

  const [productForm, setProductForm] = useState<Product>(blankProduct);
  const [featuresText, setFeaturesText] = useState('');
  const [inTheBoxText, setInTheBoxText] = useState('');


  // Trade-In / Sell Requests State
  const [tradeInRequests, setTradeInRequests] = useState<TradeInRequest[]>([]);
  const [isLoadingTradeIns, setIsLoadingTradeIns] = useState(false);
  const [tradeInSearch, setTradeInSearch] = useState('');
  const [tradeInStatusFilter, setTradeInStatusFilter] = useState<string>('all');

  // Repair Requests State
  const [repairRequests, setRepairRequests] = useState<RepairRequest[]>([]);
  const [isLoadingRepairs, setIsLoadingRepairs] = useState(false);
  const [repairSearch, setRepairSearch] = useState('');
  const [repairStatusFilter, setRepairStatusFilter] = useState<string>('all');

  // Image Lightbox Modal State
  const [lightboxImage, setLightboxImage] = useState<{
    isOpen: boolean;
    images: string[];
    currentIndex: number;
    title: string;
  }>({
    isOpen: false,
    images: [],
    currentIndex: 0,
    title: '',
  });

  const loadTradeIns = async () => {
    setIsLoadingTradeIns(true);
    try {
      const data = await fetchTradeInRequestsFromDB();
      setTradeInRequests(data);
    } catch (err) {
      console.error('[Admin] Error loading trade-ins:', err);
    } finally {
      setIsLoadingTradeIns(false);
    }
  };

  const loadRepairs = async () => {
    setIsLoadingRepairs(true);
    try {
      const data = await fetchRepairRequestsFromDB();
      setRepairRequests(data);
    } catch (err) {
      console.error('[Admin] Error loading repairs:', err);
    } finally {
      setIsLoadingRepairs(false);
    }
  };

  useEffect(() => {
    loadTradeIns();
    loadRepairs();
    // Auto-purge photos older than 10 days or for completed requests in background
    autoPurgeExpiredOrCompletedPhotos(10).catch(() => {});
  }, []);

  const handleUpdateTradeInStatus = async (id: string, newStatus: string) => {
    const ok = await updateTradeInStatusInDB(id, newStatus);
    if (ok) {
      setTradeInRequests((prev) =>
        prev.map((it) => (it.id === id ? { ...it, status: newStatus as any } : it))
      );
      showToast(`Trade-in status updated to ${newStatus}`);

      // Auto-purge photos once request is completed/paid or cancelled to free storage
      if (['Completed', 'Payout Completed', 'Trade-in Completed', 'Cancelled'].includes(newStatus)) {
        const tradeItem = tradeInRequests.find((it) => it.id === id);
        if (tradeItem && tradeItem.photos && tradeItem.photos.length > 0) {
          await purgeTradeInPhotos(id, tradeItem.photos);
          setTradeInRequests((prev) =>
            prev.map((it) => (it.id === id ? { ...it, photos: [] } : it))
          );
          showToast(`Photos for ${id} auto-purged from storage (Completed)`);
        }
      }
    } else {
      showToast('Failed to update status');
    }
  };

  const handleDeleteTradeIn = async (id: string) => {
    if (!window.confirm(`Are you sure you want to delete trade-in request ${id}?`)) return;
    const ok = await deleteTradeInRequestFromDB(id);
    if (ok) {
      setTradeInRequests((prev) => prev.filter((it) => it.id !== id));
      showToast(`Trade-in request ${id} and photos deleted`);
    } else {
      showToast('Failed to delete request');
    }
  };

  const handleManualPurgeTradeInPhotos = async (id: string, photos: string[]) => {
    if (!window.confirm(`Permanently delete all uploaded photos for trade-in request ${id} from Supabase Storage?`)) return;
    const ok = await purgeTradeInPhotos(id, photos);
    if (ok) {
      setTradeInRequests((prev) =>
        prev.map((it) => (it.id === id ? { ...it, photos: [] } : it))
      );
      showToast(`Photos permanently purged for ${id}`);
    } else {
      showToast('Failed to purge photos');
    }
  };

  const handleUpdateRepairStatus = async (id: string, newStatus: string) => {
    const ok = await updateRepairStatusInDB(id, newStatus);
    if (ok) {
      setRepairRequests((prev) =>
        prev.map((it) => (it.id === id ? { ...it, status: newStatus as any } : it))
      );
      showToast(`Repair status updated to ${newStatus}`);

      // Auto-purge photos once repair is delivered/closed or completed to free storage
      if (['Delivered', 'Delivered & Closed', 'Completed', 'Cancelled'].includes(newStatus)) {
        const repairItem = repairRequests.find((it) => it.id === id);
        if (repairItem && repairItem.photos && repairItem.photos.length > 0) {
          await purgeRepairPhotos(id, repairItem.photos);
          setRepairRequests((prev) =>
            prev.map((it) => (it.id === id ? { ...it, photos: [] } : it))
          );
          showToast(`Photos for ${id} auto-purged from storage (Service Closed)`);
        }
      }
    } else {
      showToast('Failed to update status');
    }
  };

  const handleDeleteRepair = async (id: string) => {
    if (!window.confirm(`Are you sure you want to delete repair request ${id}?`)) return;
    const ok = await deleteRepairRequestFromDB(id);
    if (ok) {
      setRepairRequests((prev) => prev.filter((it) => it.id !== id));
      showToast(`Repair request ${id} and photos deleted`);
    } else {
      showToast('Failed to delete request');
    }
  };

  const handleManualPurgeRepairPhotos = async (id: string, photos: string[]) => {
    if (!window.confirm(`Permanently delete all uploaded photos for repair request ${id} from Supabase Storage?`)) return;
    const ok = await purgeRepairPhotos(id, photos);
    if (ok) {
      setRepairRequests((prev) =>
        prev.map((it) => (it.id === id ? { ...it, photos: [] } : it))
      );
      showToast(`Photos permanently purged for ${id}`);
    } else {
      showToast('Failed to purge photos');
    }
  };

  const handleRunBatchPhotoPurge = async () => {
    const result = await autoPurgeExpiredOrCompletedPhotos(10);
    if (result.tradeInsPurged > 0 || result.repairsPurged > 0) {
      showToast(`Purged photos from ${result.tradeInsPurged} trade-ins & ${result.repairsPurged} repairs`);
      loadTradeIns();
      loadRepairs();
    } else {
      showToast('No photos older than 10 days or from completed requests found to purge');
    }
  };

  const filteredTradeIns = useMemo(() => {
    return tradeInRequests.filter((item) => {
      const matchesFilter = tradeInStatusFilter === 'all' || item.status === tradeInStatusFilter;
      const q = tradeInSearch.toLowerCase().trim();
      if (!q) return matchesFilter;
      const matchesSearch =
        item.id.toLowerCase().includes(q) ||
        item.customer_name.toLowerCase().includes(q) ||
        item.customer_phone.toLowerCase().includes(q) ||
        (item.customer_email && item.customer_email.toLowerCase().includes(q)) ||
        item.model_name.toLowerCase().includes(q) ||
        (item.city && item.city.toLowerCase().includes(q));
      return matchesFilter && matchesSearch;
    });
  }, [tradeInRequests, tradeInSearch, tradeInStatusFilter]);

  const filteredRepairs = useMemo(() => {
    return repairRequests.filter((item) => {
      const matchesFilter = repairStatusFilter === 'all' || item.status === repairStatusFilter;
      const q = repairSearch.toLowerCase().trim();
      if (!q) return matchesFilter;
      const matchesSearch =
        item.id.toLowerCase().includes(q) ||
        item.customer_name.toLowerCase().includes(q) ||
        item.customer_phone.toLowerCase().includes(q) ||
        (item.customer_email && item.customer_email.toLowerCase().includes(q)) ||
        item.console_type.toLowerCase().includes(q) ||
        item.issue_title.toLowerCase().includes(q) ||
        (item.city && item.city.toLowerCase().includes(q));
      return matchesFilter && matchesSearch;
    });
  }, [repairRequests, repairSearch, repairStatusFilter]);

  // User Accounts & Role Management State
  const [usersList, setUsersList] = useState<UserRoleRecord[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<UserRole>('admin');
  const [isAssigningRole, setIsAssigningRole] = useState(false);

  const loadUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const data = await fetchAllUsers();
      setUsersList(data);
    } catch (e) {
      console.warn('Failed to load users:', e);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const userEmail = (authUser?.email || '').trim().toLowerCase();
  const isSuperAdmin = authUser?.role === 'superadmin';

  // Catalog permission: djntechofficial@gmail.com and staff role have read-only access to catalog.
  // They can access admin panel, view analytics, and manage orders, but product additions/edits are hidden & blocked.
  const isCatalogRestricted =
    userEmail === 'djntechofficial@gmail.com' ||
    authUser?.role === 'staff';

  const canManageProducts = !isCatalogRestricted && (authUser?.role === 'admin' || authUser?.role === 'superadmin');

  // Security guard: If non-superadmin is on security tab, auto-redirect to analytics
  useEffect(() => {
    if (activeTab === 'security' && !isSuperAdmin) {
      setActiveTab('analytics');
    } else if (activeTab === 'security' && isSuperAdmin) {
      loadUsers();
    }
  }, [activeTab, isSuperAdmin]);

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      showToast('Permission Denied: Only Superadmins can assign or authorize roles.');
      return;
    }
    if (!newAdminEmail.trim() || !newAdminEmail.includes('@')) {
      showToast('Please enter a valid Gmail / email address');
      return;
    }
    setIsAssigningRole(true);
    const res = await assignUserRoleByEmail(newAdminEmail.trim(), newAdminRole);
    setIsAssigningRole(false);
    if (res.success) {
      showToast(res.message);
      setNewAdminEmail('');
      loadUsers();
    } else {
      showToast(res.message || 'Failed to assign role');
    }
  };

  const handleChangeRole = async (userId: string, targetRole: UserRole, email: string) => {
    if (!isSuperAdmin) {
      showToast('Permission Denied: Only Superadmins can change or revoke user roles.');
      return;
    }
    if (email.trim().toLowerCase() === authUser?.email?.trim().toLowerCase()) {
      showToast('Action Blocked: You cannot modify your own active Superadmin account.');
      return;
    }
    const success = await updateUserRole(userId, targetRole);
    if (success) {
      showToast(`Role updated to ${targetRole} for ${email}`);
      loadUsers();
    } else {
      showToast('Failed to update role in database');
    }
  };

  // Key Metrics
  const totalProducts = products.length;
  const hardwareCount = products.filter((p) => p.category !== 'preowned_games').length;
  const gamesCount = products.filter((p) => p.category === 'preowned_games').length;
  const totalOrders = orders.length;
  const totalRevenue = orders.reduce((acc, o) => acc + (o.total || 0), 0);

  // Product Category Navigation Pills with Live Counts
  const productNavTabs = useMemo(
    () => [
      {
        id: 'all' as ProductNavTab,
        label: 'All Catalog',
        icon: Layers,
        count: products.length,
      },
      {
        id: 'consoles' as ProductNavTab,
        label: 'Consoles',
        icon: Gamepad2,
        count: products.filter((p) => p.category === 'consoles').length,
      },
      {
        id: 'controllers' as ProductNavTab,
        label: 'Controllers',
        icon: Gamepad2,
        count: products.filter((p) => p.category === 'controllers').length,
      },
      {
        id: 'accessories' as ProductNavTab,
        label: 'Accessories',
        icon: Sparkles,
        count: products.filter((p) => p.category === 'accessories').length,
      },
      {
        id: 'ps5_games' as ProductNavTab,
        label: 'PS5 Games',
        icon: Disc,
        count: products.filter(
          (p) => p.category === 'preowned_games' && p.platform === 'PS5'
        ).length,
      },
      {
        id: 'ps4_games' as ProductNavTab,
        label: 'PS4 Games',
        icon: Disc,
        count: products.filter(
          (p) => p.category === 'preowned_games' && p.platform === 'PS4'
        ).length,
      },
      {
        id: 'xbox_games' as ProductNavTab,
        label: 'Xbox Games',
        icon: Disc,
        count: products.filter(
          (p) => p.category === 'preowned_games' && p.platform === 'Xbox'
        ).length,
      },
    ],
    [products]
  );

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Tab filter
        let matchesTab = true;
        if (activeProductTab === 'consoles') matchesTab = p.category === 'consoles';
        else if (activeProductTab === 'controllers') matchesTab = p.category === 'controllers';
        else if (activeProductTab === 'accessories') matchesTab = p.category === 'accessories';
        else if (activeProductTab === 'ps5_games') matchesTab = p.category === 'preowned_games' && p.platform === 'PS5';
        else if (activeProductTab === 'ps4_games') matchesTab = p.category === 'preowned_games' && p.platform === 'PS4';
        else if (activeProductTab === 'xbox_games') matchesTab = p.category === 'preowned_games' && p.platform === 'Xbox';

        // Search query
        const q = productSearch.trim().toLowerCase();
        const matchesSearch =
          !q ||
          p.name.toLowerCase().includes(q) ||
          (p.subtitle && p.subtitle.toLowerCase().includes(q)) ||
          p.id.toLowerCase().includes(q);

        // Availability / Stock filter
        if (stockFilter === 'available' && p.inStock === false) return false;
        if (stockFilter === 'unavailable' && p.inStock !== false) return false;

        return matchesTab && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
        return 0; // default featured
      });
  }, [products, activeProductTab, productSearch, sortBy, stockFilter]);

  // Paginated Slices
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / itemsPerPage));
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredProducts.slice(start, start + itemsPerPage);
  }, [filteredProducts, currentPage]);

  // Reset page when filters change
  const handleTabChange = (tab: ProductNavTab) => {
    setActiveProductTab(tab);
    setCurrentPage(1);
  };

  // Open Add Product Modal with smart defaults based on active tab
  const handleOpenAddProduct = () => {
    if (!canManageProducts) {
      showToast('Permission Restricted: Your role has view-only access to the product catalog.');
      return;
    }
    const newId = `product-${Date.now()}`;
    setEditingProduct(null);
    setModalTab('basic');

    let initialCategory: Category = 'consoles';
    let initialPlatform: Platform = 'PS5';

    if (activeProductTab === 'consoles') {
      initialCategory = 'consoles';
      initialPlatform = 'PS5';
    } else if (activeProductTab === 'controllers') {
      initialCategory = 'controllers';
      initialPlatform = 'PS5';
    } else if (activeProductTab === 'accessories') {
      initialCategory = 'accessories';
      initialPlatform = 'Universal';
    } else if (activeProductTab === 'ps5_games') {
      initialCategory = 'preowned_games';
      initialPlatform = 'PS5';
    } else if (activeProductTab === 'ps4_games') {
      initialCategory = 'preowned_games';
      initialPlatform = 'PS4';
    } else if (activeProductTab === 'xbox_games') {
      initialCategory = 'preowned_games';
      initialPlatform = 'Xbox';
    } else if ((activeProductTab as string) === 'nintendo_games') {
      initialCategory = 'preowned_games';
      initialPlatform = 'Switch';
    }

    setProductForm({
      ...blankProduct,
      id: newId,
      category: initialCategory,
      platform: initialPlatform,
    });
    setFeaturesText(blankProduct.features.join('\n'));
    setInTheBoxText(blankProduct.inTheBox.join('\n'));
    setIsProductModalOpen(true);
  };

  // Open Edit Product Modal
  const handleOpenEditProduct = (product: Product) => {
    if (!canManageProducts) {
      showToast('Permission Restricted: Your role has view-only access to the product catalog.');
      return;
    }
    setEditingProduct(product);
    setProductForm({ ...product });
    setFeaturesText((product.features || []).join('\n'));
    setInTheBoxText((product.inTheBox || []).join('\n'));
    setModalTab('basic');
    setIsProductModalOpen(true);
  };

  // 1-Click Availability / Stock Toggle
  const handleToggleProductAvailability = async (product: Product, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!canManageProducts) {
      showToast('Permission Restricted: Changing product availability is disabled for your role.');
      return;
    }
    const nextInStock = product.inStock === false ? true : false;
    const nextProducts = products.map((p) =>
      p.id === product.id ? { ...p, inStock: nextInStock, stockCount: nextInStock ? 999 : 0 } : p
    );
    onUpdateProducts(nextProducts);

    const success = await toggleProductAvailabilityInDB(product.id, nextInStock);
    if (!success) {
      showToast('Database update failed. Check connection.');
    } else {
      showToast(
        nextInStock
          ? `Marked "${product.name}" as Available (Visible to shoppers)`
          : `Marked "${product.name}" as Out of Stock (Hidden from store)`
      );
    }
  };

  // Save Product Form
  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageProducts) {
      showToast('Permission Restricted: Product catalog changes are disabled for your role.');
      return;
    }
    if (!productForm.name.trim()) {
      alert('Product title is required.');
      return;
    }

    const calculatedDiscount =
      productForm.mrp > productForm.price
        ? Math.round(((productForm.mrp - productForm.price) / productForm.mrp) * 100)
        : 0;

    const updatedProduct: Product = {
      ...productForm,
      inStock: productForm.inStock !== false,
      stockCount: productForm.inStock === false ? 0 : (productForm.stockCount ?? 999),
      discountPercent: calculatedDiscount,
      features: featuresText
        .split('\n')
        .map((f) => f.trim())
        .filter(Boolean),
      inTheBox: inTheBoxText
        .split('\n')
        .map((b) => b.trim())
        .filter(Boolean),
    };

    if (editingProduct) {
      const nextProducts = products.map((p) =>
        p.id === editingProduct.id ? updatedProduct : p
      );
      onUpdateProducts(nextProducts);
      upsertProductToDB(updatedProduct).then((success) => {
        if (!success) {
          showToast('Database update blocked by server security policy.');
        } else {
          showToast(`Updated "${updatedProduct.name}" in database.`);
        }
      });
    } else {
      onUpdateProducts([updatedProduct, ...products]);
      upsertProductToDB(updatedProduct).then((success) => {
        if (!success) {
          showToast('Database insert blocked by server security policy.');
        } else {
          showToast(`Added "${updatedProduct.name}" to database.`);
        }
      });
    }

    setIsProductModalOpen(false);
  };

  // Delete product
  const handleConfirmDelete = () => {
    if (!productToDelete) return;
    if (!canManageProducts) {
      showToast('Permission Restricted: Product deletion is disabled for your role.');
      setProductToDelete(null);
      return;
    }
    const nextProducts = products.filter((p) => p.id !== productToDelete.id);
    onUpdateProducts(nextProducts);
    deleteProductFromDB(productToDelete.id).then((success) => {
      if (!success) {
        showToast('Database delete blocked by server security policy.');
      } else {
        showToast(`Deleted "${productToDelete.name}".`);
      }
    });
    setProductToDelete(null);
  };

  // Update Order Status
  const handleUpdateOrderStatus = (orderId: string, status: Order['status']) => {
    const nextOrders = orders.map((o) => (o.id === orderId ? { ...o, status } : o));
    onUpdateOrders(nextOrders);
    updateOrderStatusInDB(orderId, status).then((success) => {
      if (!success) {
        showToast('Order status update blocked by server security policy.');
      } else {
        showToast(`Order #${orderId} marked as ${status}.`);
      }
    });
  };

  // Open WhatsApp Customer Notification
  const handleSendWhatsAppUpdate = (order: Order) => {
    const cleanPhone = (order.customer.phone || '').replace(/\D/g, '');
    const phoneWithCountry = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
    const itemsSummary = order.items
      .map((it) => `${it.product.name} (x${it.quantity})`)
      .join(', ');
    const message = encodeURIComponent(
      `Hello ${order.customer.fullName}!\n\nYour order #${order.id} from DJN Tech Console Store is currently: ${order.status.toUpperCase()}.\n\nItems: ${itemsSummary}\nTotal: ₹${order.total.toLocaleString('en-IN')}\n\nThank you for choosing DJN Tech!`
    );
    window.open(`https://wa.me/${phoneWithCountry}?text=${message}`, '_blank');
  };

  // Save Site Configuration
  const handleSaveSiteConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSiteConfig(configForm);
    upsertSiteConfigToDB(configForm).then((success) => {
      if (!success) {
        showToast('Site settings update blocked by server security policy.');
      } else {
        showToast('Website settings saved successfully.');
      }
    });
  };

  // Export JSON
  const handleExportProductsJson = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(products, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'djn-products-backup.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Downloaded products catalog backup (JSON)');
  };

  const handleExportSiteConfigJson = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(siteConfig, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'djn-site-config.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Downloaded site-config backup (JSON)');
  };

  // Import JSON
  const handleImportJson = () => {
    if (!importJsonText.trim()) return;
    try {
      const parsed = JSON.parse(importJsonText);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id) {
        const sanitized = parsed.map((p) => ({
          ...p,
          inStock: p.inStock !== false,
          stockCount: p.inStock === false ? 0 : (p.stockCount ?? 999),
        }));
        onUpdateProducts(sanitized);
        setImportJsonText('');
        setImportError(null);
        showToast(`Successfully imported ${sanitized.length} products!`);
      } else {
        setImportError('Invalid format: JSON must be an array of Product objects.');
      }
    } catch (err: any) {
      setImportError(`Failed to parse JSON: ${err.message}`);
    }
  };

  // Reset to Factory Default
  const handleResetToDefaults = () => {
    if (
      window.confirm(
        'Are you sure you want to restore the default catalog and settings? Any custom added products will be reset.'
      )
    ) {
      onUpdateProducts(PRODUCTS);
      onUpdateSiteConfig(DEFAULT_SITE_CONFIG);
      setConfigForm(DEFAULT_SITE_CONFIG);
      localStorage.removeItem('djn_products_v6');
      localStorage.removeItem('djn_products_v7');
      localStorage.removeItem('djn_site_config');
      showToast('Restored store catalog to default factory settings.');
    }
  };

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const q = orderSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.phone.includes(q) ||
        o.customer.email.toLowerCase().includes(q);

      const matchesStatus =
        orderStatusFilter === 'all' || o.status === orderStatusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  return (
    <div className="h-screen overflow-hidden bg-[#f8fafc] dark:bg-[#0b1120] text-gray-900 dark:text-gray-100 flex flex-col transition-colors selection:bg-blue-500 selection:text-white">
      
      {/* TOP EXECUTIVE HEADER BAR */}
      <header className="shrink-0 h-16 z-40 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-b border-gray-200/80 dark:border-gray-800 shadow-2xs">
        <div className="w-full max-w-[1920px] mx-auto px-3.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          
          {/* Brand & Connection Indicator */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-600 flex items-center justify-center text-white font-black text-xs sm:text-sm shadow-md shadow-blue-500/20 shrink-0">
              DJN
            </div>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-base font-extrabold text-gray-900 dark:text-white leading-none tracking-tight truncate">
                Store Management
              </h1>
              <p className="text-[10px] sm:text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 truncate hidden xs:block">
                Catalog, inventory, and customer orders
              </p>
            </div>
          </div>

          {/* Quick Actions & Exit Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {canManageProducts && (
              <button
                onClick={handleOpenAddProduct}
                className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span className="hidden sm:inline">Add Product</span>
                <span className="sm:hidden text-[11px]">Add</span>
              </button>
            )}

            <button
              onClick={onExit}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 transition-colors cursor-pointer"
              title="Return to customer store view"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden md:inline">View Store</span>
            </button>

            <button
              onClick={onLogout}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold text-red-600 dark:text-red-400 transition-colors cursor-pointer"
              title="Lock & Exit Admin"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>

            {/* Mobile More Sheet Trigger */}
            <button
              onClick={() => setIsMobileMoreOpen(true)}
              className="md:hidden p-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 cursor-pointer"
              aria-label="Open Admin System Menu"
            >
              <Menu className="w-4.5 h-4.5 stroke-[2]" />
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE HORIZONTAL SCROLLABLE TABS RIBBON (Touch-optimized swipeable navigation) */}
      <div className="md:hidden shrink-0 bg-white dark:bg-[#0f172a] border-b border-gray-200/80 dark:border-gray-800/80 px-3 py-2 z-20 shadow-2xs">
        <div
          ref={adminMobileRibbonRef}
          className="flex items-center gap-2 overflow-x-auto overscroll-x-contain no-scrollbar"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {[
            { id: 'analytics' as AdminTab, label: 'Analytics', count: null, icon: TrendingUp },
            { id: 'products' as AdminTab, label: 'Catalog', count: products.length, icon: Package },
            { id: 'orders' as AdminTab, label: 'Orders', count: orders.length, icon: ShoppingBag },
            { id: 'trade_ins' as AdminTab, label: 'Sell Requests', count: tradeInRequests.length, icon: ArrowLeftRight },
            { id: 'repairs' as AdminTab, label: 'Repairs', count: repairRequests.length, icon: Wrench },
            { id: 'content' as AdminTab, label: 'Banners', count: null, icon: Settings },
            { id: 'backup' as AdminTab, label: 'Backup', count: null, icon: Database },
            ...(isSuperAdmin
              ? [{ id: 'security' as AdminTab, label: 'Security', count: null, icon: KeyRound }]
              : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                data-admin-tab={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer select-none whitespace-nowrap active:scale-95 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      isActive
                        ? 'bg-white/25 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* BODY WITH VERTICAL SIDEBAR + MAIN WORKSPACE */}
      <div className="flex-1 w-full max-w-[1920px] mx-auto flex flex-col md:flex-row overflow-hidden min-h-0">
        
        {/* VERTICAL SIDEBAR NAVIGATION (DESKTOP ONLY - STATIONARY & LOCKED) */}
        <aside className="hidden md:flex md:w-64 lg:w-72 shrink-0 bg-white dark:bg-[#0f172a] border-r border-gray-200/80 dark:border-gray-800/80 flex-col p-4 md:p-5 h-full overflow-y-auto no-scrollbar z-10">
          
          <div className="mb-3 px-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              Navigation
            </span>
          </div>

          {/* Vertical Tabs List */}
          <nav className="flex flex-col gap-1.5">
            {[
              { id: 'analytics' as AdminTab, label: 'Analytics & Insights', shortLabel: 'Analytics', count: null, icon: TrendingUp },
              { id: 'products' as AdminTab, label: 'Product Catalog', shortLabel: 'Catalog', count: products.length, icon: Package },
              { id: 'orders' as AdminTab, label: 'Customer Orders', shortLabel: 'Orders', count: orders.length, icon: ShoppingBag },
              { id: 'trade_ins' as AdminTab, label: 'Sell & Trade-In', shortLabel: 'Sell Requests', count: tradeInRequests.length, icon: ArrowLeftRight },
              { id: 'repairs' as AdminTab, label: 'Console Repairs', shortLabel: 'Repairs', count: repairRequests.length, icon: Wrench },
              { id: 'content' as AdminTab, label: 'Banners & Marketing', shortLabel: 'Marketing', count: null, icon: Settings },
              { id: 'backup' as AdminTab, label: 'Backup & Restore', shortLabel: 'Backup', count: null, icon: Database },
              ...(isSuperAdmin
                ? [{ id: 'security' as AdminTab, label: 'Admin Security', shortLabel: 'Security', count: null, icon: KeyRound }]
                : []),
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer group ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 scale-[1.02]'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-blue-500'}`} />
                    <span className="truncate">{tab.label}</span>
                  </div>
                  {tab.count !== null && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ml-2 ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Sidebar Bottom Status Card */}
          <div className="mt-auto pt-4 space-y-3 border-t border-gray-100 dark:border-gray-800">
            <div className="p-3 rounded-2xl bg-gray-50 dark:bg-[#111827] border border-gray-200/60 dark:border-gray-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-gray-500 dark:text-gray-400">
                <span>Currency:</span>
                <span className="font-bold text-gray-900 dark:text-white">INR (₹)</span>
              </div>
              <div className="flex items-center justify-between text-gray-500 dark:text-gray-400">
                <span>Catalog:</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{totalProducts} Products</span>
              </div>
            </div>

            {canManageProducts && (
              <button
                onClick={handleOpenAddProduct}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-blue-50 hover:bg-blue-100/80 dark:bg-blue-950/40 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 font-bold text-xs transition-colors cursor-pointer border border-blue-200/60 dark:border-blue-900/40"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Add Product</span>
              </button>
            )}
          </div>
        </aside>

        {/* MAIN ADMIN WORKSPACE (INDEPENDENTLY SCROLLABLE WITH PADDING FOR MOBILE BOTTOM NAV) */}
        <main className="flex-1 min-w-0 h-full overflow-y-auto p-3.5 sm:p-6 lg:p-8 space-y-5 pb-24 md:pb-8">

        {/* ========================================================================= */}
        {/* TAB 0: ADVANCED ANALYTICS, GRAPHS & STORE INTELLIGENCE */}
        {/* ========================================================================= */}
        {activeTab === 'analytics' && (
          <AdminAnalytics
            products={products}
            orders={orders}
            siteConfig={siteConfig}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {/* EXECUTIVE KPI DASHBOARD STATS (Shown on other tabs) */}
        {activeTab !== 'analytics' && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            
            {/* KPI 1: Total Catalog Titles */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs relative overflow-hidden group hover:border-blue-500/40 transition-colors">
              <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Catalog Titles</span>
                <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Package className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                {totalProducts}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 mt-2">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{hardwareCount} Hardware & Accessories · {gamesCount} Games</span>
              </div>
            </div>

            {/* KPI 2: Gross Orders Revenue */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs relative overflow-hidden group hover:border-emerald-500/40 transition-colors">
              <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Gross Orders</span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                ₹{totalRevenue.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400 mt-2">
                {totalOrders} customer checkouts tracked
              </div>
            </div>

            {/* KPI 3: Store Availability */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs relative overflow-hidden group hover:border-emerald-500/40 transition-colors">
              <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Availability</span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
                100% Available
              </div>
              <div className="text-[11px] text-gray-500 dark:text-gray-400 font-medium mt-2">
                All {totalProducts} products open for checkout
              </div>
            </div>

            {/* KPI 4: Shipping Policy */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs relative overflow-hidden group hover:border-purple-500/40 transition-colors">
              <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Free Shipping</span>
                <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <Truck className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400 tracking-tight">
                Above ₹{siteConfig.freeShippingThreshold.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-gray-500 dark:text-gray-400 font-medium mt-2">
                Standard ₹{siteConfig.standardShippingFee ?? 99} for smaller orders
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 1: PRODUCT CATALOG MANAGEMENT */}
        {/* ========================================================================= */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            
            {/* Category Navigation Ribbon (1:1 Mirror of Store Navigation with smooth touch scrolling) */}
            <div
              ref={productTabsRef}
              className="p-1.5 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs flex items-center gap-1.5 overflow-x-auto overscroll-x-contain no-scrollbar"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {productNavTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeProductTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    data-prod-tab={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800/60'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Controls Bar: Search, Filters, Sorting, and Add Product */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="flex flex-1 flex-wrap items-center gap-2.5">
                
                {/* Search Field */}
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => {
                      setProductSearch(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder={`Search titles, ID, platform in ${
                      productNavTabs.find((t) => t.id === activeProductTab)?.label || 'products'
                    }...`}
                    className="w-full pl-10 pr-8 py-2 rounded-xl text-xs bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-400"
                  />
                  {productSearch && (
                    <button
                      onClick={() => {
                        setProductSearch('');
                        setCurrentPage(1);
                      }}
                      className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Sort Option */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-3 py-2 rounded-xl text-xs bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="name-asc">Title: A to Z</option>
                </select>

                {/* Stock / Availability Filter */}
                <select
                  value={stockFilter}
                  onChange={(e) => {
                    setStockFilter(e.target.value as any);
                    setCurrentPage(1);
                  }}
                  className="px-3 py-2 rounded-xl text-xs bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="all">Stock: All</option>
                  <option value="available">🟢 In Stock (Available)</option>
                  <option value="unavailable">🔴 Out of Stock (Hidden)</option>
                </select>
              </div>

              {/* Add Product Button or View Only Badge */}
              {canManageProducts ? (
                <button
                  onClick={handleOpenAddProduct}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-600/20 transition-all shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Add Product</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-xs font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                  <Eye className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>View Only Catalog</span>
                </div>
              )}
            </div>

            {/* Products Catalog Display: Mobile Responsive Cards + Desktop Data Table */}
            <div className="bg-white dark:bg-[#111827] rounded-2xl border border-gray-200/80 dark:border-gray-800 shadow-xs overflow-hidden">
              
              {/* MOBILE FIRST CARD VIEW (md:hidden) - Instant touch access to Edit, Delete & Pricing */}
              <div className="md:hidden divide-y divide-gray-100 dark:divide-gray-800/80">
                {paginatedProducts.length === 0 ? (
                  <div className="py-16 text-center text-gray-400 dark:text-gray-500 px-4">
                    <Package className="w-12 h-12 mx-auto mb-3 opacity-30 stroke-[1.5]" />
                    <p className="text-sm font-bold text-gray-700 dark:text-gray-300">
                      No products found matching filters
                    </p>
                    <p className="text-xs mt-1 text-gray-500">
                      Try resetting search keywords or switching category tabs.
                    </p>
                  </div>
                ) : (
                  paginatedProducts.map((p) => (
                    <div key={p.id} className="p-3.5 space-y-2.5 hover:bg-gray-50/60 dark:hover:bg-[#161f30]/50 transition-colors">
                      <div className="flex items-start gap-3">
                        <div className="w-14 h-16 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs">
                          {p.imageUrl ? (
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src =
                                  'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/library_600x900.jpg';
                              }}
                            />
                          ) : (
                            <Package className="w-6 h-6 text-gray-400" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-gray-900 dark:text-white text-xs leading-snug">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                            {p.subtitle || p.category}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/50 dark:border-blue-800/40">
                              {p.platform}
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                              {p.condition}
                            </span>
                            <button
                              type="button"
                              disabled={!canManageProducts}
                              onClick={(e) => handleToggleProductAvailability(p, e)}
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase transition-all flex items-center gap-1 ${
                                canManageProducts ? 'cursor-pointer active:scale-95' : 'cursor-default'
                              } ${
                                p.inStock !== false
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                  : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                              }`}
                              title={canManageProducts ? 'Tap to toggle stock availability' : undefined}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${p.inStock !== false ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                              <span>{p.inStock !== false ? 'In Stock' : 'Out of Stock'}</span>
                            </button>
                            {p.badge && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/40">
                                {p.badge}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Price & Action Buttons Row */}
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800/60">
                        <div>
                          <div className="font-extrabold text-gray-900 dark:text-white text-sm font-mono">
                            ₹{p.price.toLocaleString('en-IN')}
                          </div>
                          {p.mrp > p.price && (
                            <div className="flex items-center gap-1.5 text-[10px]">
                              <span className="text-gray-400 line-through">
                                ₹{p.mrp.toLocaleString('en-IN')}
                              </span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                {p.discountPercent}% OFF
                              </span>
                            </div>
                          )}
                        </div>

                        {canManageProducts && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEditProduct(p)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-bold transition-colors cursor-pointer active:scale-95"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setProductToDelete(p)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 text-xs font-bold transition-colors cursor-pointer active:scale-95"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* DESKTOP DATA TABLE (hidden md:block) with smooth horizontal scrolling */}
              <div
                className="hidden md:block overflow-x-auto overscroll-x-contain"
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-gray-50/80 dark:bg-[#161f30] text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider text-[11px] border-b border-gray-200/80 dark:border-gray-800">
                      <th className="py-3.5 px-4">Product Details & Cover</th>
                      <th className="py-3.5 px-3">Category</th>
                      <th className="py-3.5 px-3">Condition</th>
                      <th className="py-3.5 px-3">Price & MRP</th>
                      <th className="py-3.5 px-3">Availability</th>
                      {canManageProducts && <th className="py-3.5 px-4 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
                    {paginatedProducts.length === 0 ? (
                      <tr>
                        <td colSpan={canManageProducts ? 6 : 5} className="py-16 text-center text-gray-400 dark:text-gray-500">
                          <Package className="w-12 h-12 mx-auto mb-3 opacity-30 stroke-[1.5]" />
                          <p className="text-sm font-bold text-gray-700 dark:text-gray-300">
                            No products found matching filters
                          </p>
                          <p className="text-xs mt-1 text-gray-500">
                            Try resetting search keywords or switching category tabs.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      paginatedProducts.map((p) => (
                        <tr
                          key={p.id}
                          className="hover:bg-blue-50/30 dark:hover:bg-[#1a2333]/50 transition-colors group"
                        >
                          {/* Title & Cover Art */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-14 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs group-hover:border-blue-500/40 transition-colors">
                                {p.imageUrl ? (
                                  <img
                                    src={p.imageUrl}
                                    alt={p.name}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                    onError={(e) => {
                                      (e.currentTarget as HTMLImageElement).src =
                                        'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/library_600x900.jpg';
                                    }}
                                  />
                                ) : (
                                  <Package className="w-5 h-5 text-gray-400" />
                                )}
                              </div>
                              <div className="min-w-0 max-w-xs sm:max-w-md">
                                <div className="font-bold text-gray-900 dark:text-white truncate text-[13px] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                  {p.name}
                                </div>
                                <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                                  {p.subtitle || p.category}
                                </div>
                                <div className="flex items-center gap-1.5 mt-1">
                                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/50 dark:border-blue-800/40">
                                    {p.platform}
                                  </span>
                                  {p.badge && (
                                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/40 truncate max-w-[120px]">
                                      {p.badge}
                                    </span>
                                  )}
                                  <span className="text-[9px] font-mono text-gray-400 hidden sm:inline">
                                    ID: {p.id}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <span className="px-2 py-1 rounded-md text-[11px] font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 uppercase">
                              {p.category.replace('_', ' ')}
                            </span>
                          </td>

                          {/* Condition */}
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <span className="text-xs text-gray-700 dark:text-gray-300 font-medium">
                              {p.condition}
                            </span>
                          </td>

                          {/* Price & MRP */}
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <div className="font-bold text-gray-900 dark:text-white text-sm">
                              ₹{p.price.toLocaleString('en-IN')}
                            </div>
                            {p.mrp > p.price && (
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[11px] text-gray-400 line-through">
                                  ₹{p.mrp.toLocaleString('en-IN')}
                                </span>
                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                                  {p.discountPercent}% OFF
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Availability Toggle */}
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <button
                              type="button"
                              disabled={!canManageProducts}
                              onClick={(e) => handleToggleProductAvailability(p, e)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                                canManageProducts ? 'cursor-pointer hover:shadow-xs active:scale-95' : 'cursor-default'
                              } ${
                                p.inStock !== false
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                                  : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300/80 dark:border-rose-800/80 hover:bg-rose-100 dark:hover:bg-rose-900/50'
                              }`}
                              title={
                                canManageProducts
                                  ? p.inStock !== false
                                    ? 'Click to mark Out of Stock (Hide from store)'
                                    : 'Click to mark Available (Show in store)'
                                  : undefined
                              }
                            >
                              <span className={`w-2 h-2 rounded-full ${p.inStock !== false ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                              <span>{p.inStock !== false ? 'Available' : 'Out of Stock'}</span>
                            </button>
                          </td>

                          {/* Actions */}
                          {canManageProducts && (
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleOpenEditProduct(p)}
                                  className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors cursor-pointer"
                                  title="Edit Product Specs & Pricing"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  onClick={() => setProductToDelete(p)}
                                  className="p-1.5 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors cursor-pointer"
                                  title="Delete Product"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="p-4 border-t border-gray-100 dark:border-gray-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50/50 dark:bg-[#161f30]/50">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Showing <strong className="text-gray-900 dark:text-white">{(currentPage - 1) * itemsPerPage + 1}</strong> to{' '}
                    <strong className="text-gray-900 dark:text-white">
                      {Math.min(currentPage * itemsPerPage, filteredProducts.length)}
                    </strong>{' '}
                    of <strong className="text-gray-900 dark:text-white">{filteredProducts.length}</strong> items
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white dark:hover:bg-gray-800 transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Previous</span>
                    </button>

                    <span className="px-3 py-1.5 text-xs font-bold text-gray-700 dark:text-gray-300">
                      Page {currentPage} of {totalPages}
                    </span>

                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white dark:hover:bg-gray-800 transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: CUSTOMER ORDERS MANAGEMENT */}
        {/* ========================================================================= */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            
            {/* Orders Header & Search Toolbar */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search by Order ID, customer name, phone, or email..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl text-xs bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="all">All Order Statuses</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="Out for Delivery">Out for Delivery</option>
                  <option value="Delivered">Delivered</option>
                </select>
              </div>

              {orders.length > 0 && (
                <button
                  onClick={() => {
                    if (window.confirm('Clear all order records?')) {
                      onUpdateOrders([]);
                      showToast('Cleared order history');
                    }
                  }}
                  className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                >
                  Clear History
                </button>
              )}
            </div>

            {/* Orders Feed */}
            {filteredOrders.length === 0 ? (
              <div className="p-16 text-center rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs text-gray-400">
                <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-30 stroke-[1.5]" />
                <p className="text-sm font-bold text-gray-700 dark:text-gray-300">No orders found</p>
                <p className="text-xs mt-1 text-gray-500">
                  When customers complete checkout, their order details and shipping info will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredOrders.map((o) => (
                  <div
                    key={o.id}
                    className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs space-y-4 hover:border-blue-500/30 transition-colors"
                  >
                    {/* Top Row: ID, Date, Status & WhatsApp Dispatch Button */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-xs sm:text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-lg border border-blue-200/50 dark:border-blue-800/50">
                          #{o.id}
                        </span>
                        <div className="flex items-center gap-1.5 text-xs text-gray-400">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{o.date}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleSendWhatsAppUpdate(o)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#25d366]/10 text-[#25d366] hover:bg-[#25d366]/20 text-xs font-bold transition-colors cursor-pointer"
                          title="Open WhatsApp to send customer order notification"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Notify via WhatsApp</span>
                        </button>

                        <select
                          value={o.status}
                          onChange={(e) =>
                            handleUpdateOrderStatus(o.id, e.target.value as Order['status'])
                          }
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white cursor-pointer"
                        >
                          <option value="Confirmed">Confirmed</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Out for Delivery">Out for Delivery</option>
                          <option value="Delivered">Delivered</option>
                        </select>
                      </div>
                    </div>

                    {/* Customer & Shipping Summary Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                      <div className="space-y-1">
                        <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                          Customer
                        </span>
                        <p className="font-bold text-gray-900 dark:text-white text-sm">
                          {o.customer.fullName}
                        </p>
                        <p className="text-gray-500 flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {o.customer.phone}
                        </p>
                        <p className="text-gray-500 flex items-center gap-1">
                          <Mail className="w-3 h-3" /> {o.customer.email}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                          Shipping Address
                        </span>
                        <p className="text-gray-800 dark:text-gray-200 leading-snug">
                          {o.customer.address}
                        </p>
                        <p className="text-gray-500 font-medium">
                          {o.customer.city}, {o.customer.state} - {o.customer.pincode}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                          Payment & Total
                        </span>
                        <p className="font-black text-emerald-600 dark:text-emerald-400 text-base">
                          ₹{o.total.toLocaleString('en-IN')}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              o.customer.paymentMethod === 'razorpay'
                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300'
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            {o.customer.paymentMethod === 'razorpay' ? 'Razorpay (Paid Online)' : o.customer.paymentMethod}
                          </span>
                        </div>
                        {o.customer.paymentId && (
                          <span className="block text-[10px] font-mono text-gray-400 mt-0.5 truncate">
                            Txn ID: {o.customer.paymentId}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Ordered Items List */}
                    <div className="pt-2 border-t border-gray-100 dark:border-gray-800/60">
                      <span className="text-gray-400 block text-[10px] uppercase font-bold mb-2">
                        Purchased Items ({o.items.length})
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {o.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-gray-50 dark:bg-[#1a2333]/60 border border-gray-100 dark:border-gray-800"
                          >
                            <span className="font-medium text-gray-800 dark:text-gray-200 truncate pr-2">
                              {item.product.name} <strong className="text-blue-600">(x{item.quantity})</strong>
                            </span>
                            <span className="font-bold text-gray-900 dark:text-white shrink-0">
                              ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: SELL & TRADE-IN REQUESTS WITH PRODUCT PHOTO PREVIEWS */}
        {/* ========================================================================= */}
        {activeTab === 'trade_ins' && (
          <div className="space-y-4">
            {/* Header & Filter Toolbar */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={tradeInSearch}
                    onChange={(e) => setTradeInSearch(e.target.value)}
                    placeholder="Search by ID, customer name, phone, email, console model, city..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <select
                  value={tradeInStatusFilter}
                  onChange={(e) => setTradeInStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl text-xs bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="all">All Request Statuses</option>
                  <option value="Pending Pickup">Pending Pickup</option>
                  <option value="Inspected">Inspected</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleRunBatchPhotoPurge}
                  className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Purge photos older than 10 days or from completed requests"
                >
                  <Trash2 className="w-3.5 h-3.5 text-amber-500" />
                  <span className="hidden sm:inline">Purge Expired Photos (&gt;10d)</span>
                  <span className="sm:hidden">Purge (&gt;10d)</span>
                </button>

                <button
                  onClick={loadTradeIns}
                  disabled={isLoadingTradeIns}
                  className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Refresh trade-in requests"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingTradeIns ? 'animate-spin text-blue-600' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {/* Stat Summary Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800">
                <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">Total Sell Requests</span>
                <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">{tradeInRequests.length}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40">
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">Pending Pickup</span>
                <p className="text-xl font-bold text-amber-900 dark:text-amber-300 mt-0.5">
                  {tradeInRequests.filter((r) => r.status === 'Pending Pickup').length}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40">
                <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400">Inspected / Testing</span>
                <p className="text-xl font-bold text-blue-900 dark:text-blue-300 mt-0.5">
                  {tradeInRequests.filter((r) => r.status === 'Inspected').length}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40">
                <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">Completed & Paid</span>
                <p className="text-xl font-bold text-emerald-900 dark:text-emerald-300 mt-0.5">
                  {tradeInRequests.filter((r) => r.status === 'Completed').length}
                </p>
              </div>
            </div>

            {/* Sell Requests List */}
            {isLoadingTradeIns ? (
              <div className="p-12 text-center bg-white dark:bg-[#111827] rounded-2xl border border-gray-200/80 dark:border-gray-800">
                <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Loading Sell / Trade-in requests...</p>
              </div>
            ) : filteredTradeIns.length === 0 ? (
              <div className="p-12 text-center bg-white dark:bg-[#111827] rounded-2xl border border-gray-200/80 dark:border-gray-800 space-y-2">
                <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                  <ArrowLeftRight className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">No Sell Requests Found</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                  {tradeInSearch || tradeInStatusFilter !== 'all'
                    ? 'No requests match your current search and status filters.'
                    : 'Customer console buyback and trade-in requests will appear here with uploaded angle photos.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredTradeIns.map((trade) => {
                  const cleanPhone = (trade.customer_phone || '').replace(/\D/g, '');
                  const waUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(
                    `Hi ${trade.customer_name}! Regarding your console sell request (${trade.id}) for ${trade.model_name} at DJN Tech.`
                  )}`;

                  return (
                    <div
                      key={trade.id}
                      className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs hover:border-gray-300 dark:hover:border-gray-700 transition-all space-y-4"
                    >
                      {/* Request Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                        <div className="flex items-center gap-3">
                          <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-mono text-xs font-bold">
                            {trade.id}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {trade.created_at
                              ? new Date(trade.created_at).toLocaleString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Recently'}
                          </span>
                        </div>

                        {/* Status Dropdown */}
                        <div className="flex items-center gap-2">
                          <select
                            value={trade.status}
                            onChange={(e) => handleUpdateTradeInStatus(trade.id, e.target.value)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                              trade.status === 'Completed'
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                                : trade.status === 'Inspected'
                                ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                                : trade.status === 'Cancelled'
                                ? 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-800 text-red-700 dark:text-red-300'
                                : 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            <option value="Pending Pickup">Pending Pickup</option>
                            <option value="Inspected">Inspected / In Testing</option>
                            <option value="Completed">Completed & Paid</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>

                          <button
                            onClick={() => handleDeleteTradeIn(trade.id)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                            title="Delete request record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Request Body Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 text-xs">
                        {/* 1. Customer Details & Address (4 cols) */}
                        <div className="md:col-span-4 p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 space-y-2.5">
                          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                            Customer Details & Pickup Address
                          </span>
                          <div>
                            <p className="font-bold text-gray-900 dark:text-white text-sm">
                              {trade.customer_name}
                            </p>
                          </div>

                          <div className="space-y-1.5 text-gray-600 dark:text-gray-300">
                            <div className="flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              <span className="font-medium">{trade.customer_phone}</span>
                              <a
                                href={`tel:${trade.customer_phone}`}
                                className="text-[11px] text-blue-600 hover:underline ml-auto"
                              >
                                Call
                              </a>
                            </div>

                            {trade.customer_email && (
                              <div className="flex items-center gap-2">
                                <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="truncate">{trade.customer_email}</span>
                                <a
                                  href={`mailto:${trade.customer_email}`}
                                  className="text-[11px] text-blue-600 hover:underline ml-auto"
                                >
                                  Email
                                </a>
                              </div>
                            )}

                            <div className="flex items-start gap-2 pt-1 border-t border-gray-200/50 dark:border-gray-700/50">
                              <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                              <div className="flex-1">
                                <p className="leading-relaxed">
                                  {trade.pickup_address}
                                  {trade.city ? `, ${trade.city}` : ''}
                                  {trade.pincode ? ` - ${trade.pincode}` : ''}
                                </p>
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                    `${trade.pickup_address} ${trade.city || ''} ${trade.pincode || ''}`
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 mt-0.5"
                                >
                                  <span>View on Maps</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </div>

                            {trade.customer_upi && (
                              <div className="pt-1.5 border-t border-gray-200/50 dark:border-gray-700/50 flex items-center justify-between">
                                <span className="text-[11px] text-gray-500">Payout UPI:</span>
                                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                  {trade.customer_upi}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 2. Console Details & Valuation (4 cols) */}
                        <div className="md:col-span-4 p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 space-y-2.5">
                          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                            Console Details & Valuation
                          </span>
                          <div>
                            <p className="font-bold text-gray-900 dark:text-white text-sm">
                              {trade.model_name}
                            </p>
                            <span className="text-[11px] text-blue-600 font-semibold uppercase">
                              Brand: {trade.brand}
                            </span>
                          </div>

                          <div className="space-y-1 text-gray-600 dark:text-gray-300">
                            <p>
                              <strong>Condition:</strong> {trade.condition}
                            </p>
                            <p>
                              <strong>Warranty Seal:</strong>{' '}
                              <span className={trade.warranty_seal_intact ? 'text-emerald-600' : 'text-amber-600'}>
                                {trade.warranty_seal_intact ? 'Intact (Never opened)' : 'Opened / Damaged (-₹1,000)'}
                              </span>
                            </p>
                            <p>
                              <strong>Extra Controller:</strong>{' '}
                              {trade.has_extra_controller ? 'Yes (+₹2,200)' : 'No'}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-gray-200/50 dark:border-gray-700/50 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] text-gray-500">Cash Quote</span>
                              <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                                ₹{trade.cash_estimate.toLocaleString('en-IN')}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] text-gray-500">Store Credit</span>
                              <p className="text-base font-extrabold text-blue-600 dark:text-blue-400">
                                ₹{trade.store_credit_estimate.toLocaleString('en-IN')}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* 3. Uploaded Product Photos Preview (4 cols) */}
                        <div className="md:col-span-4 p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 space-y-2.5 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider flex items-center gap-1.5">
                                <Camera className="w-3.5 h-3.5 text-blue-600" />
                                Product Photos ({trade.photos?.length || 0})
                              </span>
                              {trade.photos && trade.photos.length > 0 ? (
                                <div className="flex items-center gap-2">
                                  <span
                                    className="text-[10px] text-blue-600 font-semibold cursor-pointer hover:underline"
                                    onClick={() =>
                                      setLightboxImage({
                                        isOpen: true,
                                        images: trade.photos || [],
                                        currentIndex: 0,
                                        title: `${trade.customer_name} - ${trade.model_name}`,
                                      })
                                    }
                                  >
                                    View all
                                  </span>
                                  <span className="text-gray-300 dark:text-gray-700">·</span>
                                  <button
                                    type="button"
                                    onClick={() => handleManualPurgeTradeInPhotos(trade.id, trade.photos || [])}
                                    title="Purge photos permanently from Supabase Storage"
                                    className="text-[10px] text-red-500 hover:text-red-700 font-semibold cursor-pointer hover:underline"
                                  >
                                    Purge
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                                  Purged
                                </span>
                              )}
                            </div>

                            {trade.photos && trade.photos.length > 0 ? (
                              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                {trade.photos.map((photoUrl, pIdx) => (
                                  <div
                                    key={pIdx}
                                    onClick={() =>
                                      setLightboxImage({
                                        isOpen: true,
                                        images: trade.photos || [],
                                        currentIndex: pIdx,
                                        title: `${trade.customer_name} - ${trade.model_name} (Angle ${pIdx + 1})`,
                                      })
                                    }
                                    className="group relative aspect-square rounded-xl overflow-hidden bg-gray-200 dark:bg-gray-700 cursor-pointer border border-gray-200 dark:border-gray-700 shadow-2xs hover:shadow-md transition-all"
                                    title="Click to preview full-screen"
                                  >
                                    <img
                                      src={photoUrl}
                                      alt={`Angle ${pIdx + 1}`}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                      <Maximize2 className="w-4 h-4 drop-shadow" />
                                    </div>
                                    <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[9px] text-center font-bold py-0.5">
                                      Angle {pIdx + 1}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="p-4 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 text-center text-gray-400 space-y-1">
                                <CheckCircle2 className="w-5 h-5 mx-auto text-emerald-500 opacity-80" />
                                <p className="text-[11px] font-medium text-gray-600 dark:text-gray-300">
                                  Photos purged (Storage freed)
                                </p>
                                <p className="text-[10px] text-gray-400">
                                  Auto-deleted after completion / 10-day retention
                                </p>
                              </div>
                            )}
                          </div>

                          {/* Quick WhatsApp Action Button */}
                          <div className="pt-2">
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>WhatsApp Customer</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: CONSOLE REPAIRS WITH PRODUCT / FAULT PHOTO PREVIEWS */}
        {/* ========================================================================= */}
        {activeTab === 'repairs' && (
          <div className="space-y-4">
            {/* Header & Filter Toolbar */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={repairSearch}
                    onChange={(e) => setRepairSearch(e.target.value)}
                    placeholder="Search by Job ID, customer, phone, issue, console type, city..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <select
                  value={repairStatusFilter}
                  onChange={(e) => setRepairStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl text-xs bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="all">All Repair Statuses</option>
                  <option value="Request Received">Request Received</option>
                  <option value="In Repair">In Repair</option>
                  <option value="Tested">Tested & QA Passed</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleRunBatchPhotoPurge}
                  className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Purge photos older than 10 days or from completed requests"
                >
                  <Trash2 className="w-3.5 h-3.5 text-amber-500" />
                  <span className="hidden sm:inline">Purge Expired Photos (&gt;10d)</span>
                  <span className="sm:hidden">Purge (&gt;10d)</span>
                </button>

                <button
                  onClick={loadRepairs}
                  disabled={isLoadingRepairs}
                  className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Refresh repair jobs"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRepairs ? 'animate-spin text-blue-600' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {/* Stat Summary Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800">
                <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">Total Repair Jobs</span>
                <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">{repairRequests.length}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40">
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">Requests Received</span>
                <p className="text-xl font-bold text-amber-900 dark:text-amber-300 mt-0.5">
                  {repairRequests.filter((r) => r.status === 'Request Received').length}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40">
                <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400">In Bench Repair</span>
                <p className="text-xl font-bold text-blue-900 dark:text-blue-300 mt-0.5">
                  {repairRequests.filter((r) => r.status === 'In Repair').length}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40">
                <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">Delivered & Closed</span>
                <p className="text-xl font-bold text-emerald-900 dark:text-emerald-300 mt-0.5">
                  {repairRequests.filter((r) => r.status === 'Delivered').length}
                </p>
              </div>
            </div>

            {/* Repairs List */}
            {isLoadingRepairs ? (
              <div className="p-12 text-center bg-white dark:bg-[#111827] rounded-2xl border border-gray-200/80 dark:border-gray-800">
                <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Loading console repair jobs...</p>
              </div>
            ) : filteredRepairs.length === 0 ? (
              <div className="p-12 text-center bg-white dark:bg-[#111827] rounded-2xl border border-gray-200/80 dark:border-gray-800 space-y-2">
                <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                  <Wrench className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">No Repair Requests Found</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                  {repairSearch || repairStatusFilter !== 'all'
                    ? 'No repair requests match your active filters.'
                    : 'Customer console and controller repair booking requests will appear here with uploaded angle photos.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRepairs.map((repair) => {
                  const cleanPhone = (repair.customer_phone || '').replace(/\D/g, '');
                  const waUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(
                    `Hi ${repair.customer_name}! Regarding your console repair job (${repair.id}) for ${repair.console_type} - ${repair.issue_title} at DJN Tech.`
                  )}`;

                  return (
                    <div
                      key={repair.id}
                      className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs hover:border-gray-300 dark:hover:border-gray-700 transition-all space-y-4"
                    >
                      {/* Job Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                        <div className="flex items-center gap-3">
                          <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-mono text-xs font-bold">
                            {repair.id}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {repair.created_at
                              ? new Date(repair.created_at).toLocaleString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Recently'}
                          </span>
                        </div>

                        {/* Status Dropdown */}
                        <div className="flex items-center gap-2">
                          <select
                            value={repair.status}
                            onChange={(e) => handleUpdateRepairStatus(repair.id, e.target.value)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                              repair.status === 'Delivered'
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                                : repair.status === 'In Repair'
                                ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                                : repair.status === 'Tested'
                                ? 'bg-purple-50 dark:bg-purple-950/50 border-purple-300 dark:border-purple-800 text-purple-700 dark:text-purple-300'
                                : repair.status === 'Cancelled'
                                ? 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-800 text-red-700 dark:text-red-300'
                                : 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            <option value="Request Received">Request Received</option>
                            <option value="In Repair">In Repair (Bench)</option>
                            <option value="Tested">Tested & QA Passed</option>
                            <option value="Delivered">Delivered & Closed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>

                          <button
                            onClick={() => handleDeleteRepair(repair.id)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                            title="Delete repair job"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Job Body Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 text-xs">
                        {/* 1. Customer Details & Address (4 cols) */}
                        <div className="md:col-span-4 p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 space-y-2.5">
                          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                            Customer & Pickup Address
                          </span>
                          <div>
                            <p className="font-bold text-gray-900 dark:text-white text-sm">
                              {repair.customer_name}
                            </p>
                          </div>

                          <div className="space-y-1.5 text-gray-600 dark:text-gray-300">
                            <div className="flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              <span className="font-medium">{repair.customer_phone}</span>
                              <a
                                href={`tel:${repair.customer_phone}`}
                                className="text-[11px] text-blue-600 hover:underline ml-auto"
                              >
                                Call
                              </a>
                            </div>

                            {repair.customer_email && (
                              <div className="flex items-center gap-2">
                                <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="truncate">{repair.customer_email}</span>
                                <a
                                  href={`mailto:${repair.customer_email}`}
                                  className="text-[11px] text-blue-600 hover:underline ml-auto"
                                >
                                  Email
                                </a>
                              </div>
                            )}

                            <div className="flex items-start gap-2 pt-1 border-t border-gray-200/50 dark:border-gray-700/50">
                              <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                              <div className="flex-1">
                                <p className="leading-relaxed">
                                  {repair.pickup_address}
                                  {repair.city ? `, ${repair.city}` : ''}
                                  {repair.pincode ? ` - ${repair.pincode}` : ''}
                                </p>
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                    `${repair.pickup_address} ${repair.city || ''} ${repair.pincode || ''}`
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 mt-0.5"
                                >
                                  <span>View on Maps</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 2. Device & Fault Details (4 cols) */}
                        <div className="md:col-span-4 p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 space-y-2.5">
                          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                            Hardware & Issue Details
                          </span>
                          <div>
                            <p className="font-bold text-gray-900 dark:text-white text-sm">
                              {repair.console_type}
                            </p>
                            <span className="text-[11px] text-blue-600 font-semibold">
                              {repair.issue_title}
                            </span>
                          </div>

                          <div className="space-y-1 text-gray-600 dark:text-gray-300">
                            {repair.notes && (
                              <p className="p-2 rounded-lg bg-white dark:bg-gray-900/60 border border-gray-200/60 dark:border-gray-800 leading-relaxed text-[11px]">
                                {repair.notes}
                              </p>
                            )}
                          </div>

                          <div className="pt-2 border-t border-gray-200/50 dark:border-gray-700/50 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] text-gray-500">Estimated Cost</span>
                              <p className="text-base font-extrabold text-blue-600 dark:text-blue-400">
                                ₹{repair.estimated_cost.toLocaleString('en-IN')}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                                90-Day Warranty
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* 3. Uploaded Photos Preview (4 cols) */}
                        <div className="md:col-span-4 p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 space-y-2.5 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider flex items-center gap-1.5">
                                <Camera className="w-3.5 h-3.5 text-blue-600" />
                                Fault & Device Photos ({repair.photos?.length || 0})
                              </span>
                              {repair.photos && repair.photos.length > 0 ? (
                                <div className="flex items-center gap-2">
                                  <span
                                    className="text-[10px] text-blue-600 font-semibold cursor-pointer hover:underline"
                                    onClick={() =>
                                      setLightboxImage({
                                        isOpen: true,
                                        images: repair.photos || [],
                                        currentIndex: 0,
                                        title: `${repair.customer_name} - ${repair.console_type}`,
                                      })
                                    }
                                  >
                                    View all
                                  </span>
                                  <span className="text-gray-300 dark:text-gray-700">·</span>
                                  <button
                                    type="button"
                                    onClick={() => handleManualPurgeRepairPhotos(repair.id, repair.photos || [])}
                                    title="Purge photos permanently from Supabase Storage"
                                    className="text-[10px] text-red-500 hover:text-red-700 font-semibold cursor-pointer hover:underline"
                                  >
                                    Purge
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                                  Purged
                                </span>
                              )}
                            </div>

                            {repair.photos && repair.photos.length > 0 ? (
                              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                {repair.photos.map((photoUrl, pIdx) => (
                                  <div
                                    key={pIdx}
                                    onClick={() =>
                                      setLightboxImage({
                                        isOpen: true,
                                        images: repair.photos || [],
                                        currentIndex: pIdx,
                                        title: `${repair.customer_name} - ${repair.console_type} (Angle ${pIdx + 1})`,
                                      })
                                    }
                                    className="group relative aspect-square rounded-xl overflow-hidden bg-gray-200 dark:bg-gray-700 cursor-pointer border border-gray-200 dark:border-gray-700 shadow-2xs hover:shadow-md transition-all"
                                    title="Click to preview full-screen"
                                  >
                                    <img
                                      src={photoUrl}
                                      alt={`Angle ${pIdx + 1}`}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                      <Maximize2 className="w-4 h-4 drop-shadow" />
                                    </div>
                                    <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[9px] text-center font-bold py-0.5">
                                      Angle {pIdx + 1}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="p-4 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 text-center text-gray-400 space-y-1">
                                <CheckCircle2 className="w-5 h-5 mx-auto text-emerald-500 opacity-80" />
                                <p className="text-[11px] font-medium text-gray-600 dark:text-gray-300">
                                  Photos purged (Storage freed)
                                </p>
                                <p className="text-[10px] text-gray-400">
                                  Auto-deleted after completion / 10-day retention
                                </p>
                              </div>
                            )}
                          </div>

                          {/* Quick WhatsApp Action Button */}
                          <div className="pt-2">
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>WhatsApp Customer</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: WEBSITE BANNERS & MARKETING SETTINGS */}
        {/* ========================================================================= */}
        {activeTab === 'content' && (
          <form onSubmit={handleSaveSiteConfig} className="space-y-6">
            
            {/* Contact Details Card */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100 dark:border-gray-800">
                <Phone className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                    Store Contact & Customer Support
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Controls phone numbers, WhatsApp quick links, and official email across the entire website.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-semibold block mb-1">Store Phone / Calling Number *</label>
                  <input
                    type="text"
                    required
                    value={configForm.phone}
                    onChange={(e) => setConfigForm({ ...configForm, phone: e.target.value })}
                    placeholder="+91 84464 39374"
                    className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-[10px] text-gray-400 mt-1 block">
                    Displayed in header, footer & contact support buttons.
                  </span>
                </div>

                <div>
                  <label className="font-semibold block mb-1">WhatsApp Digits (without + or spaces) *</label>
                  <input
                    type="text"
                    required
                    value={configForm.whatsappNumber}
                    onChange={(e) =>
                      setConfigForm({
                        ...configForm,
                        whatsappNumber: e.target.value.replace(/\D/g, ''),
                      })
                    }
                    placeholder="918446439374"
                    className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                  <span className="text-[10px] text-gray-400 mt-1 block">
                    Used for direct wa.me chat links (e.g. 918446439374).
                  </span>
                </div>

                <div>
                  <label className="font-semibold block mb-1">Store Support Email *</label>
                  <input
                    type="email"
                    required
                    value={configForm.email}
                    onChange={(e) => setConfigForm({ ...configForm, email: e.target.value })}
                    placeholder="djntechofficial@gmail.com"
                    className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="font-semibold block mb-1">Instagram Profile Link</label>
                  <input
                    type="url"
                    value={configForm.instagram}
                    onChange={(e) => setConfigForm({ ...configForm, instagram: e.target.value })}
                    placeholder="https://instagram.com/djntech"
                    className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Announcement Ticker */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100 dark:border-gray-800">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                    Announcement Marquee
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Update the infinite scrolling ticker announcement displayed across the site.
                  </p>
                </div>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold block mb-1">Running Marquee Announcement Ticker</label>
                  <textarea
                    rows={2}
                    value={configForm.marqueeAnnouncement}
                    onChange={(e) => setConfigForm({ ...configForm, marqueeAnnouncement: e.target.value })}
                    placeholder="FREE DELIVERY ON ORDERS ABOVE ₹1,000 · TESTED PRE-OWNED GAMES & CONSOLES"
                    className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {/* Live Marquee Ticker Preview */}
                  <div className="mt-2 p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200/50 dark:border-blue-900/40 text-[11px] text-blue-700 dark:text-blue-300 overflow-hidden whitespace-nowrap">
                    <strong>Preview: </strong> {configForm.marqueeAnnouncement}
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Gateway (Razorpay) */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100 dark:border-gray-800">
                <CreditCard className="w-5 h-5 text-indigo-600" />
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                    Razorpay Payment Gateway API
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Powers instant UPI, Credit/Debit cards, NetBanking and EMI checkout.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-semibold block mb-1">Razorpay Key ID (Live / Test)</label>
                  <input
                    type="text"
                    value={configForm.razorpayKeyId || ''}
                    onChange={(e) => setConfigForm({ ...configForm, razorpayKeyId: e.target.value.trim() })}
                    placeholder="rzp_live_... or rzp_test_..."
                    className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs font-mono text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 text-[11px] text-blue-800 dark:text-blue-300 flex flex-col justify-center">
                  <span className="font-bold flex items-center gap-1.5 mb-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    256-Bit SSL Encryption Active
                  </span>
                  <span>
                    When configured, customers can pay directly with UPI, Cards, NetBanking or EMI.
                  </span>
                </div>
              </div>
            </div>

            {/* Shipping & Delivery Charges Policy */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100 dark:border-gray-800">
                <Truck className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                    Shipping & Delivery Charges Configuration
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Control standard delivery fees and the minimum cart value for free express shipping.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-semibold block mb-1">Standard Shipping Fee (₹)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                    <input
                      type="number"
                      min="0"
                      value={configForm.standardShippingFee ?? 99}
                      onChange={(e) => {
                        const val = Math.max(0, parseInt(e.target.value) || 0);
                        setConfigForm({ ...configForm, standardShippingFee: val });
                      }}
                      placeholder="99 (Set to 0 for storewide free shipping)"
                      className="w-full pl-8 bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs font-mono text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <span className="text-[11px] text-gray-400 mt-1 block">
                    Applied on orders below the free shipping threshold. Enter <strong>0</strong> to give free delivery on every order.
                  </span>
                </div>

                <div>
                  <label className="font-semibold block mb-1">Free Shipping Order Threshold (₹)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                    <input
                      type="number"
                      min="0"
                      value={configForm.freeShippingThreshold ?? 1000}
                      onChange={(e) => {
                        const val = Math.max(0, parseInt(e.target.value) || 0);
                        setConfigForm({ ...configForm, freeShippingThreshold: val });
                      }}
                      placeholder="1000"
                      className="w-full pl-8 bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs font-mono text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <span className="text-[11px] text-gray-400 mt-1 block">
                    Orders with total cart value equal to or above this amount get free shipping automatically.
                  </span>
                </div>
              </div>

              {/* Dynamic Live Policy Preview Banner */}
              <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 text-[11px] text-blue-900 dark:text-blue-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>
                    <strong>Current Active Rule: </strong> 
                    {(configForm.standardShippingFee ?? 99) === 0 ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">Storewide 100% Free Shipping on all orders!</span>
                    ) : (
                      <>
                        Orders under ₹{(configForm.freeShippingThreshold ?? 1000).toLocaleString('en-IN')} pay ₹{configForm.standardShippingFee ?? 99} delivery. Orders ₹{(configForm.freeShippingThreshold ?? 1000).toLocaleString('en-IN')}+ get <strong className="text-emerald-600 dark:text-emerald-400 font-bold">FREE delivery</strong>.
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Store Maintenance Mode Control */}
            <div className={`p-5 sm:p-6 rounded-2xl border transition-all space-y-4 ${
              configForm.maintenanceMode
                ? 'bg-amber-500/5 dark:bg-amber-500/10 border-amber-300 dark:border-amber-600/50'
                : 'bg-white dark:bg-[#111827] border-gray-200/80 dark:border-gray-800'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    configForm.maintenanceMode 
                      ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400' 
                      : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                  }`}>
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                      <span>Store Maintenance Mode</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        configForm.maintenanceMode
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                      }`}>
                        {configForm.maintenanceMode ? 'Active (Maintenance Screen Live)' : 'Disabled (Store Online)'}
                      </span>
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      When enabled, regular visitors see the Under Maintenance screen with WhatsApp ordering & countdown.
                    </p>
                  </div>
                </div>

                {/* Master Switch */}
                <button
                  type="button"
                  onClick={() =>
                    setConfigForm({
                      ...configForm,
                      maintenanceMode: !configForm.maintenanceMode,
                    })
                  }
                  className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-sm ${
                    configForm.maintenanceMode
                      ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20'
                      : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200'
                  }`}
                >
                  <Power className="w-4 h-4" />
                  <span>{configForm.maintenanceMode ? 'Turn OFF Maintenance' : 'Turn ON Maintenance'}</span>
                </button>
              </div>

              {/* Maintenance Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1">
                <div>
                  <label className="font-semibold block mb-1">Maintenance Headline *</label>
                  <input
                    type="text"
                    value={configForm.maintenanceHeadline || ''}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, maintenanceHeadline: e.target.value })
                    }
                    placeholder="Upgrading the Gaming Experience"
                    className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-[10px] text-gray-400 mt-1 block">
                    Large title banner displayed on the maintenance screen.
                  </span>
                </div>

                <div className="sm:col-span-2 p-4 rounded-xl bg-gray-50 dark:bg-[#1a2333]/50 border border-gray-200 dark:border-gray-700/80 space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-gray-200 dark:border-gray-700">
                    <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span className="font-bold text-xs text-gray-900 dark:text-white">
                      Store Reopening Date & Time (Controls Live Countdown Clock)
                    </span>
                  </div>

                  {/* Date Time Picker & Customer Notice */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="font-semibold block mb-1 text-gray-700 dark:text-gray-300">
                        Target Date & Time *
                      </label>
                      <input
                        type="datetime-local"
                        value={(() => {
                          const parsed = parseMaintenanceReturn(configForm.maintenanceEstimatedReturn);
                          const d = parsed.targetDate || new Date(Date.now() + 4 * 60 * 60 * 1000);
                          const pad = (n: number) => String(n).padStart(2, '0');
                          return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
                        })()}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) return;
                          const d = new Date(val);
                          if (!isNaN(d.getTime())) {
                            const now = new Date();
                            const isToday = now.toDateString() === d.toDateString();
                            const tomorrow = new Date(now);
                            tomorrow.setDate(tomorrow.getDate() + 1);
                            const isTomorrow = tomorrow.toDateString() === d.toDateString();
                            const timeStr = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
                            const prefix = isToday ? 'Back Today at ' : isTomorrow ? 'Back Tomorrow at ' : `Back ${d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} at `;
                            const display = `${prefix}${timeStr} IST`;
                            setConfigForm({
                              ...configForm,
                              maintenanceEstimatedReturn: `${d.toISOString()}||${display}`,
                            });
                          }
                        }}
                        className="w-full bg-white dark:bg-[#111827] border border-gray-300 dark:border-gray-600 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                      />
                      <span className="text-[10px] text-gray-400 mt-1 block">
                        The live countdown timer on the maintenance page will tick down to this exact minute.
                      </span>
                    </div>

                    <div>
                      <label className="font-semibold block mb-1 text-gray-700 dark:text-gray-300">
                        Customer Display Notice *
                      </label>
                      <input
                        type="text"
                        value={(() => {
                          const parsed = parseMaintenanceReturn(configForm.maintenanceEstimatedReturn);
                          return parsed.displayText;
                        })()}
                        onChange={(e) => {
                          const parsed = parseMaintenanceReturn(configForm.maintenanceEstimatedReturn);
                          const iso = parsed.isoString || new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();
                          setConfigForm({
                            ...configForm,
                            maintenanceEstimatedReturn: `${iso}||${e.target.value}`,
                          });
                        }}
                        placeholder="Back Today at 6:00 PM IST"
                        className="w-full bg-white dark:bg-[#111827] border border-gray-300 dark:border-gray-600 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <span className="text-[10px] text-gray-400 mt-1 block">
                        Displayed right below the countdown blocks.
                      </span>
                    </div>
                  </div>

                  {/* 1-Tap Quick Preset Buttons */}
                  <div>
                    <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 block mb-1.5">
                      1-Tap Quick Presets:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: '+1 Hour', hours: 1 },
                        { label: '+2 Hours', hours: 2 },
                        { label: '+4 Hours', hours: 4 },
                        { label: '+8 Hours', hours: 8 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            const d = new Date(Date.now() + preset.hours * 60 * 60 * 1000);
                            d.setMinutes(Math.round(d.getMinutes() / 5) * 5, 0, 0);
                            const now = new Date();
                            const isToday = now.toDateString() === d.toDateString();
                            const tomorrow = new Date(now);
                            tomorrow.setDate(tomorrow.getDate() + 1);
                            const isTomorrow = tomorrow.toDateString() === d.toDateString();
                            const timeStr = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
                            const prefix = isToday ? 'Back Today at ' : isTomorrow ? 'Back Tomorrow at ' : `Back ${d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} at `;
                            const display = `${prefix}${timeStr} IST`;
                            setConfigForm({
                              ...configForm,
                              maintenanceEstimatedReturn: `${d.toISOString()}||${display}`,
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#111827] hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-gray-200 dark:border-gray-700 text-[11px] font-medium text-gray-700 dark:text-gray-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}

                      {[
                        { label: 'Today 9:00 PM', hour24: 21, dayOffset: 0 },
                        { label: 'Tomorrow 10:00 AM', hour24: 10, dayOffset: 1 },
                        { label: 'Tomorrow 6:00 PM', hour24: 18, dayOffset: 1 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            const d = new Date();
                            d.setDate(d.getDate() + preset.dayOffset);
                            d.setHours(preset.hour24, 0, 0, 0);
                            const now = new Date();
                            const isToday = now.toDateString() === d.toDateString();
                            const tomorrow = new Date(now);
                            tomorrow.setDate(tomorrow.getDate() + 1);
                            const isTomorrow = tomorrow.toDateString() === d.toDateString();
                            const timeStr = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
                            const prefix = isToday ? 'Back Today at ' : isTomorrow ? 'Back Tomorrow at ' : `Back ${d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} at `;
                            const display = `${prefix}${timeStr} IST`;
                            setConfigForm({
                              ...configForm,
                              maintenanceEstimatedReturn: `${d.toISOString()}||${display}`,
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#111827] hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-gray-200 dark:border-gray-700 text-[11px] font-medium text-gray-700 dark:text-gray-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live Timer Preview Strip */}
                  <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 text-[11px] text-blue-800 dark:text-blue-300 flex items-center justify-between">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Live Site Display Notice:</span>
                    </span>
                    <span className="font-bold">
                      {parseMaintenanceReturn(configForm.maintenanceEstimatedReturn).displayText}
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="font-semibold block mb-1">Customer Notice / Explanation</label>
                  <textarea
                    rows={2}
                    value={configForm.maintenanceMessage || ''}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, maintenanceMessage: e.target.value })
                    }
                    placeholder="We are currently performing scheduled maintenance, optimizing server performance, and restocking our verified PlayStation & Xbox inventory. We will be back online shortly!"
                    className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-sm shadow-md shadow-blue-600/20 transition-all cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Website Settings</span>
              </button>
            </div>
          </form>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: BACKUP & DATA MANAGEMENT */}
        {/* ========================================================================= */}
        {activeTab === 'backup' && (
          <div className="space-y-6">
            
            {/* Export JSON Card */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100 dark:border-gray-800">
                <Download className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                    Export Backup Data (JSON)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Download full offline backups of your store catalog and settings.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={handleExportProductsJson}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download products.json ({products.length} Items)</span>
                </button>

                <button
                  onClick={handleExportSiteConfigJson}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold text-xs transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download site-config.json</span>
                </button>
              </div>
            </div>

            {/* Import JSON Card */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100 dark:border-gray-800">
                <Upload className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                    Import Products JSON
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Paste valid Product array JSON to restore or batch-update the catalog.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <textarea
                  rows={4}
                  value={importJsonText}
                  onChange={(e) => {
                    setImportJsonText(e.target.value);
                    setImportError(null);
                  }}
                  placeholder='Paste JSON here (e.g. [{"id": "ps5-slim-disc", "name": "...", ...}])'
                  className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-3 font-mono text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

                {importError && (
                  <p className="text-xs text-red-500 font-medium">{importError}</p>
                )}

                <button
                  onClick={handleImportJson}
                  disabled={!importJsonText.trim()}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs transition-all cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Apply & Import Catalog</span>
                </button>
              </div>
            </div>

            {/* Factory Reset Card */}
            <div className="p-5 sm:p-6 rounded-2xl bg-red-50/50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 shadow-xs space-y-3">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-red-600" />
                <div>
                  <h3 className="font-bold text-sm text-red-700 dark:text-red-400">
                    Reset Store to Default Fallback
                  </h3>
                  <p className="text-xs text-red-600/80 dark:text-red-400/80">
                    Restore the standard baseline products and clear local override cache.
                  </p>
                </div>
              </div>

              <button
                onClick={handleResetToDefaults}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition-all cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset Local Cache</span>
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: ADMIN SECURITY & DATABASE CREDENTIALS */}
        {/* ========================================================================= */}
        {activeTab === 'security' && isSuperAdmin && (
          <div className="space-y-6">
            
            {/* Header Card */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-200/60 dark:border-blue-900/40">
                  <KeyRound className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                    Administrator Authentication & Database Security
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Role-Based Access Control (RBAC) backed by Supabase Google OAuth & Row Level Security.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs font-semibold text-emerald-700 dark:text-emerald-300 self-start sm:self-auto">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>Active Session: Authenticated ({authUser?.role || 'admin'})</span>
              </div>
            </div>

            {/* Active Admin Profile Banner */}
            <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-blue-900/40 via-indigo-900/30 to-purple-900/40 border border-blue-500/30 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {authUser?.avatarUrl ? (
                  <img
                    src={authUser.avatarUrl}
                    alt={authUser.fullName}
                    className="w-12 h-12 rounded-2xl border-2 border-blue-400 object-cover shadow-sm"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                    {authUser?.fullName?.[0] || 'A'}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                      {authUser?.fullName || 'Administrator'}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-600 dark:text-blue-300 text-[10px] font-black uppercase tracking-wider border border-blue-500/30">
                      {authUser?.role || 'Superadmin'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {authUser?.email || 'Logged in via Google OAuth'} · Protected by Supabase Row Level Security (RLS)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loadUsers}
                  disabled={isLoadingUsers}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-gray-700 dark:text-gray-200 border border-white/20 text-xs font-semibold transition-all cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingUsers ? 'animate-spin' : ''}`} />
                  <span>Refresh Users</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-all cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {/* Users & Roles Management Card */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-2.5">
                  <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <div>
                    <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                      Authorized Accounts & Role Management (public.users)
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Assign roles to Gmail accounts. Users with "staff", "admin", or "superadmin" can access the admin panel with role-based privileges.
                    </p>
                  </div>
                </div>
              </div>

              {/* Add New Authorized Gmail Form (Superadmin Only) */}
              {isSuperAdmin ? (
                <form onSubmit={handleAssignRole} className="p-4 rounded-xl bg-gray-50 dark:bg-[#161f30] border border-gray-200 dark:border-gray-700/80 space-y-3">
                  <h4 className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-blue-600" />
                    <span>Authorize New Gmail Account</span>
                  </h4>
                  <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                    <div className="relative flex-1">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none" />
                      <input
                        type="email"
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="e.g. yourname@gmail.com"
                        required
                        className="w-full pl-9 pr-3 py-2 bg-white dark:bg-[#1f293d] border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-medium text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <select
                      value={newAdminRole}
                      onChange={(e) => setNewAdminRole(e.target.value as UserRole)}
                      className="px-3 py-2 bg-white dark:bg-[#1f293d] border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="admin">Admin (Full Store Management)</option>
                      <option value="superadmin">Superadmin (All Privileges)</option>
                      <option value="staff">Staff (Orders & View-Only Catalog)</option>
                      <option value="customer">Customer (Standard User)</option>
                    </select>
                    <button
                      type="submit"
                      disabled={isAssigningRole}
                      className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{isAssigningRole ? 'Assigning...' : 'Assign Role'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-start sm:items-center gap-3">
                  <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
                  <div className="text-xs text-amber-800 dark:text-amber-200">
                    <span className="font-bold">Team Role Permissions Restricted:</span>
                    <span className="ml-1 text-amber-700 dark:text-amber-300">
                      Only <strong>Superadmins</strong> can authorize new accounts or modify team access roles. As an <strong>Admin</strong>, you have full privileges to manage store catalog, orders, pricing, banners, and settings.
                    </span>
                  </div>
                </div>
              )}

              {/* Users Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-800 text-gray-400 text-[11px] font-semibold uppercase tracking-wider">
                      <th className="pb-2.5">User / Email</th>
                      <th className="pb-2.5">Assigned Role</th>
                      <th className="pb-2.5">Registered</th>
                      <th className="pb-2.5 text-right">Quick Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {usersList.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-gray-400">
                          {isLoadingUsers ? 'Loading accounts from Supabase...' : 'No accounts recorded in public.users yet. Users are automatically added upon Google Sign-In.'}
                        </td>
                      </tr>
                    ) : (
                      usersList.map((u) => {
                        const isSuper = u.role === 'superadmin';
                        const isAdmin = u.role === 'admin' || isSuper;
                        const isSelf = u.email.trim().toLowerCase() === authUser?.email?.trim().toLowerCase();
                        return (
                          <tr key={u.id || u.email} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                            <td className="py-3">
                              <div className="flex items-center gap-2.5">
                                {u.avatarUrl ? (
                                  <img src={u.avatarUrl} alt="" className="w-7 h-7 rounded-full object-cover" />
                                ) : (
                                  <div className="w-7 h-7 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center font-bold text-[11px]">
                                    {u.fullName?.[0] || u.email[0].toUpperCase()}
                                  </div>
                                )}
                                <div>
                                  <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-1.5">
                                    <span>{u.fullName || u.email.split('@')[0]}</span>
                                    {isSelf && (
                                      <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold">(You)</span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-gray-400 font-mono">{u.email}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                  isSuper
                                    ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-800'
                                    : isAdmin
                                    ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800'
                                    : u.role === 'staff'
                                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                                }`}
                              >
                                {isAdmin && <ShieldCheck className="w-3 h-3" />}
                                <span className="capitalize">{u.role}</span>
                              </span>
                            </td>
                            <td className="py-3 text-[11px] text-gray-400">
                              {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'Active'}
                            </td>
                            <td className="py-3 text-right">
                              {!isSuperAdmin ? (
                                <span className="text-[11px] text-gray-400 italic">Superadmin Only</span>
                              ) : isSelf ? (
                                <span className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">(Your Account)</span>
                              ) : isSuper ? (
                                <span className="text-[11px] text-purple-600 dark:text-purple-400 font-bold">Protected Superadmin</span>
                              ) : u.role === 'admin' ? (
                                <button
                                  type="button"
                                  onClick={() => handleChangeRole(u.id, 'customer', u.email)}
                                  className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                                >
                                  Revoke Admin
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleChangeRole(u.id, 'admin', u.email)}
                                  className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                                >
                                  Grant Admin
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Role Hierarchy Matrix & Session Security */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Card 1: Role Hierarchy & Permissions Matrix */}
              <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100 dark:border-gray-800">
                  <ShieldCheck className="w-5 h-5 text-blue-600" />
                  <div>
                    <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                      Role Hierarchy & Access Matrix
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      System permissions enforce strict separation between Store Operations and Team Administration.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  {/* Superadmin Tier */}
                  <div className="p-3.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-900/40">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                        <span>👑 Superadmin (Store Owner)</span>
                      </span>
                      <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-purple-200 dark:bg-purple-900 text-purple-800 dark:text-purple-200">
                        All Privileges
                      </span>
                    </div>
                    <p className="text-[11px] text-purple-700 dark:text-purple-300/80">
                      Full control over store catalog, orders, and financial settings, plus exclusive ability to invite, promote, and revoke Admin accounts.
                    </p>
                  </div>

                  {/* Admin Tier */}
                  <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/40">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                        <span>🛡️ Admin (Store Manager)</span>
                      </span>
                      <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-blue-200 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                        Store Operations
                      </span>
                    </div>
                    <p className="text-[11px] text-blue-700 dark:text-blue-300/80">
                      Can create/edit/delete products, manage customer orders, update banners, and run backups. <strong>Cannot</strong> grant or revoke team roles.
                    </p>
                  </div>

                  {/* Staff Tier */}
                  <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/40">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                        <span>📦 Staff (Support & Dispatch)</span>
                      </span>
                      <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-emerald-200 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200">
                        Orders Only
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300/80">
                      Can inspect incoming customer orders and mark fulfillment status. Restricted from editing pricing or catalog items.
                    </p>
                  </div>

                  {/* Customer Tier */}
                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#1a2333] border border-gray-200/70 dark:border-gray-800/70">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-gray-800 dark:text-gray-200">
                        👤 Customer (Store Shopper)
                      </span>
                      <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                        Standard
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      Standard customer account. Admin button is completely invisible. Can browse, buy, and view their own personal order history.
                    </p>
                  </div>
                </div>
              </div>

              {/* Card 2: Active Session & Cloud Protection */}
              <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-800 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100 dark:border-gray-800">
                  <KeyRound className="w-5 h-5 text-emerald-600" />
                  <div>
                    <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                      Active Session & Cloud Encryption
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Google OAuth 2.0 with cryptographic JWT session validation.
                    </p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#1a2333] border border-gray-200/70 dark:border-gray-700/70 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Current Login:</span>
                      <span className="font-bold text-gray-900 dark:text-white font-mono text-[11px]">
                        {authUser?.email || 'Authenticated'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Session Role:</span>
                      <span className="font-bold uppercase text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                        {authUser?.role || 'Admin'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Row Level Security:</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Enforced in Database
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Auth Method:</span>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">
                        Passwordless Google OAuth (2FA)
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/40 text-[11px] text-blue-800 dark:text-blue-300">
                    <strong>Zero Passwords to Maintain:</strong> Because access is tied directly to your verified Google Account, there are no static passwords that can be brute-forced or stolen.
                  </div>

                  <button
                    type="button"
                    onClick={onLogout}
                    className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/50 text-red-600 dark:text-red-300 font-bold text-xs border border-red-200 dark:border-red-800/60 transition-all cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out & Lock Session</span>
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}
      </main>
    </div>


      {/* ========================================================================= */}
      {/* PRODUCT ADD / EDIT MODAL WITH LIVE CARD PREVIEW */}
      {/* ========================================================================= */}
      {isProductModalOpen && canManageProducts && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="relative w-full max-w-4xl max-h-[92vh] rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 shadow-2xl flex flex-col overflow-hidden my-auto">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between shrink-0 bg-gray-50/50 dark:bg-[#161f30]">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white leading-tight">
                    {editingProduct ? `Edit: ${editingProduct.name}` : 'Add New Product to Store'}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Configure specifications, price, features, and media
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsProductModalOpen(false)}
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Sub-Tabs */}
            <div className="px-6 pt-3 pb-0 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2 overflow-x-auto shrink-0 bg-white dark:bg-[#111827]">
              {[
                { id: 'basic' as const, label: '1. Basic Info & Image' },
                { id: 'pricing' as const, label: '2. Pricing & Offers' },
                { id: 'specs' as const, label: '3. Features & In The Box' },
                { id: 'warranty' as const, label: '4. Warranty & Details' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModalTab(tab.id)}
                  className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    modalTab === tab.id
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Modal Body & Live Preview Split */}
            <form id="product-admin-form" onSubmit={handleSaveProduct} className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs overscroll-contain">
              
              {/* Form Input Columns (Left / 7 cols) */}
              <div className="lg:col-span-7 space-y-4">
                
                {/* SUB-TAB 1: Basic Info & Image */}
                {modalTab === 'basic' && (
                  <div className="space-y-4 animate-in fade-in duration-100">
                    <div>
                      <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">
                        Product Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={productForm.name}
                        onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                        placeholder="e.g. PlayStation 5 Slim (Disc Edition)"
                        className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">
                        Subtitle / Highlights Line
                      </label>
                      <input
                        type="text"
                        value={productForm.subtitle}
                        onChange={(e) => setProductForm({ ...productForm, subtitle: e.target.value })}
                        placeholder="e.g. 1TB Custom SSD · 4K 120Hz · Ray Tracing"
                        className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">Category *</label>
                        <select
                          value={productForm.category}
                          onChange={(e) => setProductForm({ ...productForm, category: e.target.value as Category })}
                          className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="consoles">Consoles</option>
                          <option value="controllers">Controllers</option>
                          <option value="preowned_games">Pre-Owned Games</option>
                          <option value="accessories">Accessories</option>
                        </select>
                      </div>

                      <div>
                        <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">Platform *</label>
                        <select
                          value={productForm.platform}
                          onChange={(e) => setProductForm({ ...productForm, platform: e.target.value as Platform })}
                          className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="PS5">PlayStation 5 (PS5)</option>
                          <option value="PS4">PlayStation 4 (PS4)</option>
                          <option value="Xbox">Xbox Series X|S / Xbox One</option>
                          <option value="Switch">Nintendo Switch</option>
                          <option value="Universal">Universal</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">
                        High-Resolution Image URL
                      </label>
                      <input
                        type="url"
                        value={productForm.imageUrl || ''}
                        onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                        placeholder="https://... or /hero-ps5-slim.png"
                        className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <span className="text-[10px] text-gray-400 mt-1 block">
                        Direct image link or local path. Instant live preview is visible on the right.
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">Product Badge</label>
                        <input
                          type="text"
                          value={productForm.badge || ''}
                          onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })}
                          placeholder="e.g. BESTSELLER, 4K GAMING, GOTY"
                          className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">Condition Tag</label>
                        <select
                          value={productForm.condition}
                          onChange={(e) => setProductForm({ ...productForm, condition: e.target.value as Condition })}
                          className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="Brand New Sealed">Brand New Sealed</option>
                          <option value="Pre-Owned Grade A+">Pre-Owned Grade A+</option>
                          <option value="Pre-Owned Grade A">Pre-Owned Grade A</option>
                          <option value="DJN Certified Refurbished">DJN Certified Refurbished</option>
                        </select>
                      </div>
                    </div>

                    {/* Store Availability */}
                    <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-gray-800 dark:text-gray-200 text-xs">
                          Store Availability & Stock Status
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                          {productForm.inStock !== false
                            ? '🟢 Available (Item is displayed on website & customers can order)'
                            : '🔴 Out of Stock (Item is hidden from customer browsing until restocked)'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setProductForm({
                            ...productForm,
                            inStock: productForm.inStock === false ? true : false,
                            stockCount: productForm.inStock === false ? 999 : 0,
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 shadow-xs ${
                          productForm.inStock !== false
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-rose-600 hover:bg-rose-700 text-white'
                        }`}
                      >
                        {productForm.inStock !== false ? 'In Stock (Available)' : 'Out of Stock (Hidden)'}
                      </button>
                    </div>
                  </div>
                )}

                {/* SUB-TAB 2: Pricing & Inventory */}
                {modalTab === 'pricing' && (
                  <div className="space-y-4 animate-in fade-in duration-100">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">
                          Selling Price (₹) *
                        </label>
                        <input
                          type="number"
                          required
                          min={0}
                          value={productForm.price}
                          onChange={(e) => setProductForm({ ...productForm, price: Number(e.target.value) })}
                          className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">
                          Original MRP (₹) *
                        </label>
                        <input
                          type="number"
                          required
                          min={0}
                          value={productForm.mrp}
                          onChange={(e) => setProductForm({ ...productForm, mrp: Number(e.target.value) })}
                          className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    {/* Auto-Calculated Discount Callout */}
                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-800/40 text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
                      <span>Calculated Customer Discount:</span>
                      <strong className="text-sm font-black">
                        {productForm.mrp > productForm.price
                          ? `${Math.round(((productForm.mrp - productForm.price) / productForm.mrp) * 100)}% OFF`
                          : '0% OFF'}
                      </strong>
                    </div>

                    {/* Store Availability & Stock Status */}
                    <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-gray-800 dark:text-gray-200 text-xs">
                          Inventory Availability
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                          {productForm.inStock !== false
                            ? '🟢 Available (Customer can add to cart)'
                            : '🔴 Out of Stock (Hidden from storefront)'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setProductForm({
                            ...productForm,
                            inStock: productForm.inStock === false ? true : false,
                            stockCount: productForm.inStock === false ? 999 : 0,
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 shadow-xs ${
                          productForm.inStock !== false
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-rose-600 hover:bg-rose-700 text-white'
                        }`}
                      >
                        {productForm.inStock !== false ? 'In Stock (Available)' : 'Out of Stock (Hidden)'}
                      </button>
                    </div>
                  </div>
                )}

                {/* SUB-TAB 3: Features & In The Box */}
                {modalTab === 'specs' && (
                  <div className="space-y-4 animate-in fade-in duration-100">
                    <div>
                      <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">
                        Bullet Features (1 per line)
                      </label>
                      <textarea
                        rows={4}
                        value={featuresText}
                        onChange={(e) => setFeaturesText(e.target.value)}
                        placeholder="Slimmer design with 1TB ultra-high speed internal SSD&#10;Haptic feedback and adaptive triggers&#10;DJN Tech Store Warranty"
                        className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">
                        In The Box Package Items (1 per line)
                      </label>
                      <textarea
                        rows={3}
                        value={inTheBoxText}
                        onChange={(e) => setInTheBoxText(e.target.value)}
                        placeholder="PS5 Slim Console&#10;DualSense Wireless Controller&#10;HDMI 2.1 Cable&#10;Power Cord"
                        className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">
                        Long Product Overview / Story
                      </label>
                      <textarea
                        rows={3}
                        value={productForm.description}
                        onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                        className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                )}

                {/* SUB-TAB 4: Warranty & QA Details */}
                {modalTab === 'warranty' && (
                  <div className="space-y-4 animate-in fade-in duration-100">
                    <div>
                      <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">
                        Warranty Terms Text
                      </label>
                      <input
                        type="text"
                        value={productForm.warranty}
                        onChange={(e) => setProductForm({ ...productForm, warranty: e.target.value })}
                        placeholder="e.g. 1 Month Shop Warranty (Warranty does not cover physical and liquid damage)"
                        className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">Genre / Category Tag</label>
                        <input
                          type="text"
                          value={productForm.genre || ''}
                          onChange={(e) => setProductForm({ ...productForm, genre: e.target.value })}
                          placeholder="e.g. Next-Gen Console, Action RPG"
                          className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">Edition</label>
                        <input
                          type="text"
                          value={productForm.edition || ''}
                          onChange={(e) => setProductForm({ ...productForm, edition: e.target.value })}
                          placeholder="e.g. Standard Disc Edition"
                          className="w-full bg-gray-50 dark:bg-[#1a2333] border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Live Preview Panel (Right / 5 cols) */}
              <div className="lg:col-span-5 flex flex-col justify-between p-4 rounded-xl bg-gray-50 dark:bg-[#161f30] border border-gray-200 dark:border-gray-700/80">
                <div>
                  <div className="flex items-center justify-between pb-2 mb-3 border-b border-gray-200 dark:border-gray-700 text-gray-400">
                    <span className="text-[10px] uppercase font-bold tracking-wider">Live Customer Card Preview</span>
                    <Eye className="w-3.5 h-3.5" />
                  </div>

                  {/* Mock Card Preview */}
                  <div className="w-full max-w-[210px] mx-auto rounded-xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 shadow-md overflow-hidden">
                    <div className="relative aspect-4/3 bg-gray-100 dark:bg-gray-800 flex items-center justify-center p-2 overflow-hidden">
                      {productForm.imageUrl ? (
                        <img
                          src={productForm.imageUrl}
                          alt={productForm.name}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/library_600x900.jpg';
                          }}
                        />
                      ) : (
                        <Package className="w-10 h-10 text-gray-400 opacity-40" />
                      )}

                      {productForm.badge && (
                        <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#111827] text-white">
                          {productForm.badge}
                        </span>
                      )}
                    </div>

                    <div className="p-3 text-left">
                      <div className="text-[10px] text-gray-400 font-semibold mb-0.5">
                        {productForm.platform} · {productForm.condition}
                      </div>
                      <p className="font-bold text-gray-900 dark:text-white text-xs truncate">
                        {productForm.name || 'Product Title'}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span className="font-bold text-gray-900 dark:text-white text-xs">
                          ₹{productForm.price.toLocaleString('en-IN')}
                        </span>
                        {productForm.mrp > productForm.price && (
                          <span className="text-[10px] text-gray-400 line-through">
                            ₹{productForm.mrp.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </form>

            {/* Modal Sticky Footer Bar - ALWAYS visible and accessible on mobile & desktop */}
            <div className="px-5 sm:px-6 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50/95 dark:bg-[#161f30]/95 backdrop-blur-sm flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                <span className="font-semibold text-gray-700 dark:text-gray-300">
                  {modalTab === 'basic' && 'Step 1/4: Basic Info'}
                  {modalTab === 'pricing' && 'Step 2/4: Pricing & MRP'}
                  {modalTab === 'specs' && 'Step 3/4: Specs & In The Box'}
                  {modalTab === 'warranty' && 'Step 4/4: Warranty & Policy'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800 cursor-pointer active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="product-admin-form"
                  className="px-4 sm:px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Save to Store</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {productToDelete && canManageProducts && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 shadow-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Delete "{productToDelete.name}"?
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                This item will be permanently removed from your online catalog and cloud database.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md shadow-red-600/20 cursor-pointer"
              >
                Yes, Delete Item
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE STICKY BOTTOM NAVIGATION BAR FOR ADMIN */}
      <nav
        aria-label="Admin Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-xl border-t border-gray-200/80 dark:border-gray-800/80 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_25px_rgba(0,0,0,0.5)] transition-colors"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="grid grid-cols-5 h-14 items-center px-1">
          {/* 1. Analytics */}
          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex flex-col items-center justify-center py-1 transition-colors cursor-pointer select-none ${
              activeTab === 'analytics'
                ? 'text-blue-600 dark:text-blue-400 font-bold'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <TrendingUp className={`w-5 h-5 ${activeTab === 'analytics' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            <span className="text-[10px] mt-0.5 leading-none">Analytics</span>
          </button>

          {/* 2. Catalog */}
          <button
            onClick={() => setActiveTab('products')}
            className={`flex flex-col items-center justify-center py-1 transition-colors cursor-pointer select-none relative ${
              activeTab === 'products'
                ? 'text-blue-600 dark:text-blue-400 font-bold'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <div className="relative">
              <Package className={`w-5 h-5 ${activeTab === 'products' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
              <span className="absolute -top-1 -right-2 min-w-4 h-4 px-1 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center">
                {products.length}
              </span>
            </div>
            <span className="text-[10px] mt-0.5 leading-none">Catalog</span>
          </button>

          {/* 3. Orders */}
          <button
            onClick={() => setActiveTab('orders')}
            className={`flex flex-col items-center justify-center py-1 transition-colors cursor-pointer select-none relative ${
              activeTab === 'orders'
                ? 'text-blue-600 dark:text-blue-400 font-bold'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <div className="relative">
              <ShoppingBag className={`w-5 h-5 ${activeTab === 'orders' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
              {orders.length > 0 && (
                <span className="absolute -top-1 -right-2 min-w-4 h-4 px-1 rounded-full bg-emerald-600 text-white text-[9px] font-bold flex items-center justify-center">
                  {orders.length}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5 leading-none">Orders</span>
          </button>

          {/* 4. Marketing */}
          <button
            onClick={() => setActiveTab('content')}
            className={`flex flex-col items-center justify-center py-1 transition-colors cursor-pointer select-none ${
              activeTab === 'content'
                ? 'text-blue-600 dark:text-blue-400 font-bold'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Settings className={`w-5 h-5 ${activeTab === 'content' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            <span className="text-[10px] mt-0.5 leading-none">Banners</span>
          </button>

          {/* 5. More */}
          <button
            onClick={() => setIsMobileMoreOpen(true)}
            className={`flex flex-col items-center justify-center py-1 transition-colors cursor-pointer select-none ${
              activeTab === 'backup' || (isSuperAdmin && activeTab === 'security') || isMobileMoreOpen
                ? 'text-blue-600 dark:text-blue-400 font-bold'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Menu className="w-5 h-5 stroke-[1.8]" />
            <span className="text-[10px] mt-0.5 leading-none">More</span>
          </button>
        </div>
      </nav>

      {/* MOBILE ADMINISTRATIVE BOTTOM SHEET DRAWER */}
      {isMobileMoreOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end">
          {/* Backdrop */}
          <div
            onClick={() => setIsMobileMoreOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in"
          />

          {/* Sheet */}
          <div className="relative w-full max-h-[85vh] bg-white dark:bg-[#0f172a] rounded-t-3xl border-t border-gray-200 dark:border-gray-800 p-5 space-y-4 overflow-y-auto shadow-2xl z-10 animate-in slide-in-from-bottom duration-200">
            {/* Sheet Header */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
                  DJN
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white leading-tight">Admin System & Controls</h3>
                  <p className="text-[10px] text-gray-400">Settings, backup & store navigation</p>
                </div>
              </div>
              <button
                onClick={() => setIsMobileMoreOpen(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Actions List */}
            <div className="space-y-1.5">
              <button
                onClick={() => {
                  setActiveTab('analytics');
                  setIsMobileMoreOpen(false);
                }}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'analytics'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-50 dark:bg-gray-800/60 text-gray-800 dark:text-gray-200 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-4 h-4 text-blue-500" />
                  <span>Analytics & Financial Intelligence</span>
                </div>
              </button>

              <button
                onClick={() => {
                  setActiveTab('products');
                  setIsMobileMoreOpen(false);
                }}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'products'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-50 dark:bg-gray-800/60 text-gray-800 dark:text-gray-200 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Package className="w-4 h-4 text-indigo-500" />
                  <span>Product Catalog</span>
                </div>
                <span className="text-[10px] bg-white/20 dark:bg-gray-700 px-2 py-0.5 rounded-full">
                  {products.length} Items
                </span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('orders');
                  setIsMobileMoreOpen(false);
                }}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'orders'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-50 dark:bg-gray-800/60 text-gray-800 dark:text-gray-200 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ShoppingBag className="w-4 h-4 text-emerald-500" />
                  <span>Customer Orders & WhatsApp</span>
                </div>
                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                  {orders.length}
                </span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('trade_ins');
                  setIsMobileMoreOpen(false);
                }}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'trade_ins'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-50 dark:bg-gray-800/60 text-gray-800 dark:text-gray-200 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ArrowLeftRight className="w-4 h-4 text-blue-500" />
                  <span>Sell & Trade-In Requests</span>
                </div>
                <span className="text-[10px] bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full font-bold">
                  {tradeInRequests.length}
                </span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('repairs');
                  setIsMobileMoreOpen(false);
                }}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'repairs'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-50 dark:bg-gray-800/60 text-gray-800 dark:text-gray-200 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Wrench className="w-4 h-4 text-amber-500" />
                  <span>Console & Controller Repairs</span>
                </div>
                <span className="text-[10px] bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-full font-bold">
                  {repairRequests.length}
                </span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('content');
                  setIsMobileMoreOpen(false);
                }}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'content'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-50 dark:bg-gray-800/60 text-gray-800 dark:text-gray-200 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Settings className="w-4 h-4 text-amber-500" />
                  <span>Banners & Marketing Settings</span>
                </div>
              </button>

              <button
                onClick={() => {
                  setActiveTab('backup');
                  setIsMobileMoreOpen(false);
                }}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'backup'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-50 dark:bg-gray-800/60 text-gray-800 dark:text-gray-200 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Database className="w-4 h-4 text-purple-500" />
                  <span>Backup & Restore (JSON Export)</span>
                </div>
              </button>

              {isSuperAdmin && (
                <button
                  onClick={() => {
                    setActiveTab('security');
                    setIsMobileMoreOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    activeTab === 'security'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-50 dark:bg-gray-800/60 text-gray-800 dark:text-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <KeyRound className="w-4 h-4 text-rose-500" />
                    <span>Admin Security & Team Roles</span>
                  </div>
                </button>
              )}
            </div>

            {/* Quick Utility Actions */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
              {canManageProducts && (
                <button
                  onClick={() => {
                    setIsMobileMoreOpen(false);
                    handleOpenAddProduct();
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Product to Store</span>
                </button>
              )}

              <button
                onClick={() => {
                  setIsMobileMoreOpen(false);
                  onExit();
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Return to Storefront View</span>
              </button>

              <button
                onClick={() => {
                  setIsMobileMoreOpen(false);
                  onLogout();
                }}
                className="w-full py-2.5 px-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Lock & Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Resolution Image Lightbox Modal for Trade-In & Repair Photos */}
      {lightboxImage.isOpen && lightboxImage.images.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setLightboxImage((prev) => ({ ...prev, isOpen: false }))}
        >
          <div
            className="relative max-w-4xl w-full max-h-[92vh] flex flex-col items-center bg-gray-950/80 rounded-3xl border border-gray-800 p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Lightbox Top Header */}
            <div className="w-full flex items-center justify-between text-white pb-3 border-b border-gray-800">
              <div className="min-w-0 pr-3">
                <h4 className="text-sm font-bold truncate text-white">
                  {lightboxImage.title}
                </h4>
                <span className="text-xs text-blue-400 font-medium">
                  Photo Angle {lightboxImage.currentIndex + 1} of {lightboxImage.images.length}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxImage.images[lightboxImage.currentIndex]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
                  title="Open original high-res in new tab"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span className="hidden sm:inline">Open Original</span>
                </a>
                <button
                  onClick={() => setLightboxImage((prev) => ({ ...prev, isOpen: false }))}
                  className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-colors cursor-pointer"
                  title="Close preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Lightbox Main Image Preview with Previous/Next Controls */}
            <div className="relative w-full flex-1 flex items-center justify-center min-h-[280px] max-h-[68vh] my-3 overflow-hidden rounded-2xl bg-black/60">
              <img
                src={lightboxImage.images[lightboxImage.currentIndex]}
                alt={`Angle ${lightboxImage.currentIndex + 1}`}
                className="max-h-[66vh] max-w-full object-contain rounded-xl shadow-2xl transition-all duration-200"
              />

              {lightboxImage.images.length > 1 && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxImage((prev) => ({
                        ...prev,
                        currentIndex:
                          (prev.currentIndex - 1 + prev.images.length) % prev.images.length,
                      }));
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/70 hover:bg-black/90 text-white backdrop-blur-xs transition-colors cursor-pointer shadow-lg hover:scale-105 active:scale-95"
                    title="Previous angle"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxImage((prev) => ({
                        ...prev,
                        currentIndex: (prev.currentIndex + 1) % prev.images.length,
                      }));
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/70 hover:bg-black/90 text-white backdrop-blur-xs transition-colors cursor-pointer shadow-lg hover:scale-105 active:scale-95"
                    title="Next angle"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              )}
            </div>

            {/* Bottom Angle Strip Thumbnails */}
            {lightboxImage.images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto p-1.5 max-w-full no-scrollbar">
                {lightboxImage.images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxImage((prev) => ({ ...prev, currentIndex: idx }));
                    }}
                    className={`relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                      idx === lightboxImage.currentIndex
                        ? 'border-blue-500 scale-105 shadow-md shadow-blue-500/30'
                        : 'border-gray-800 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`Thumb ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-0 inset-x-0 bg-black/70 text-[9px] text-white text-center font-bold">
                      {idx + 1}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
