import { createClient } from '@supabase/supabase-js';
import { Product, Order, SiteConfig, UserRole, UserRoleRecord } from '../types/store';
import { PRODUCTS } from '../data/products';
import { DEFAULT_SITE_CONFIG } from '../data/siteConfig';
import type { GoogleReview } from '../data/googleReviews';

// Environment variables or fallback credentials
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://rudqiwifokllmjpfcnbp.supabase.co';

const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_246KDnCvK0ivkk8yBm1JIw_meJd3uN9';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Maps database row to Product type
 */
export function mapRowToProduct(row: any): Product {
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle || '',
    category: row.category,
    platform: row.platform,
    condition: row.condition,
    mrp: Number(row.mrp) || 0,
    price: Number(row.price) || 0,
    discountPercent: Number(row.discount_percent) || 0,
    rating: Number(row.rating) || 4.5,
    reviewCount: Number(row.review_count) || 0,
    inStock: row.in_stock !== false && (row.stock_count === null || row.stock_count === undefined || Number(row.stock_count) > 0),
    stockCount: row.stock_count !== undefined && row.stock_count !== null ? Number(row.stock_count) : (row.in_stock === false ? 0 : 999),
    badge: row.badge || undefined,
    features: Array.isArray(row.features) ? row.features : [],
    description: row.description || '',
    inTheBox: Array.isArray(row.in_the_box) ? row.in_the_box : [],
    warranty: row.warranty || '',
    discCondition: row.disc_condition || undefined,
    color: row.color || undefined,
    themeColor: row.theme_color || '#0070D1',
    genre: row.genre || undefined,
    storage: row.storage || undefined,
    edition: row.edition || undefined,
    imageUrl: row.image_url || undefined,
    reviews: Array.isArray(row.reviews) ? row.reviews : [],
    isEnquiryOnly: row.id === 'gta-6-disc' || Number(row.price) === 0 || Boolean(row.is_enquiry_only),
    whatsappMessage: row.id === 'gta-6-disc'
      ? 'Hi DJN Tech, I want to pre-order / enquire about Grand Theft Auto VI (GTA 6) PS5 Digital Edition. Please share the pricing, release date, and booking details.'
      : undefined,
  };
}

/**
 * Maps Product type to database row
 */
export function mapProductToRow(prod: Product) {
  return {
    id: prod.id,
    name: prod.name,
    subtitle: prod.subtitle,
    category: prod.category,
    platform: prod.platform === 'Nintendo' ? 'Switch' : prod.platform,
    condition: prod.condition,
    mrp: prod.mrp,
    price: prod.price,
    discount_percent: prod.discountPercent,
    rating: prod.rating,
    review_count: prod.reviewCount,
    in_stock: prod.inStock !== false,
    stock_count: prod.inStock === false ? 0 : (prod.stockCount ?? 999),
    badge: prod.badge || null,
    features: prod.features || [],
    description: prod.description || '',
    in_the_box: prod.inTheBox || [],
    warranty: prod.warranty || '',
    disc_condition: prod.discCondition || null,
    color: prod.color || null,
    theme_color: prod.themeColor || '#0070D1',
    genre: prod.genre || null,
    storage: prod.storage || null,
    edition: prod.edition || null,
    image_url: prod.imageUrl || null,
    reviews: prod.reviews || [],
    updated_at: new Date().toISOString(),
  };
}

/**
 * Maps database row to Order type
 */
export function mapRowToOrder(row: any): Order {
  return {
    id: row.id,
    date: row.created_at
      ? new Date(row.created_at).toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      : new Date().toLocaleString(),
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal) || 0,
    discount: Number(row.discount) || 0,
    shipping: Number(row.shipping) || 0,
    total: Number(row.total) || 0,
    customer: {
      fullName: row.customer_name || '',
      phone: row.customer_phone || '',
      email: row.customer_email || '',
      address: row.address || '',
      city: row.city || '',
      state: row.state || '',
      pincode: row.pincode || '',
      paymentMethod: row.payment_method || 'razorpay',
      paymentId: row.payment_id || undefined,
      notes: row.notes || undefined,
    },
    status: row.status || 'Confirmed',
    estimatedDelivery: row.estimated_delivery || '3-5 Business Days',
    paymentId: row.payment_id || undefined,
    userId: row.user_id || undefined,
  };
}

/**
 * Maps Order type to database row
 */
export function mapOrderToRow(order: Order) {
  return {
    id: order.id,
    customer_name: order.customer.fullName,
    customer_phone: order.customer.phone,
    customer_email: order.customer.email,
    address: order.customer.address,
    city: order.customer.city,
    state: order.customer.state,
    pincode: order.customer.pincode,
    items: order.items,
    subtotal: order.subtotal,
    discount: order.discount,
    shipping: order.shipping,
    total: order.total,
    payment_method: order.customer.paymentMethod,
    payment_id: order.customer.paymentId || order.paymentId || null,
    status: order.status,
    estimated_delivery: order.estimatedDelivery,
    notes: order.customer.notes || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

/**
 * Maps database row to SiteConfig type
 */
export function mapRowToSiteConfig(row: any): SiteConfig {
  return {
    storeName: row.store_name || DEFAULT_SITE_CONFIG.storeName,
    phone: row.phone || DEFAULT_SITE_CONFIG.phone,
    whatsappNumber: row.whatsapp_number || DEFAULT_SITE_CONFIG.whatsappNumber,
    email: row.email || DEFAULT_SITE_CONFIG.email,
    instagram: row.instagram || DEFAULT_SITE_CONFIG.instagram,
    supportHours: row.support_hours || DEFAULT_SITE_CONFIG.supportHours,
    address: row.address || DEFAULT_SITE_CONFIG.address,
    marqueeAnnouncement: row.marquee_announcement || DEFAULT_SITE_CONFIG.marqueeAnnouncement,
    heroHeadline: row.hero_headline || DEFAULT_SITE_CONFIG.heroHeadline,
    heroSubheadline: row.hero_subheadline || DEFAULT_SITE_CONFIG.heroSubheadline,
    promoCode: row.promo_code || DEFAULT_SITE_CONFIG.promoCode,
    promoDiscountPercent: Number(row.promo_discount_percent) || DEFAULT_SITE_CONFIG.promoDiscountPercent,
    freeShippingThreshold: Number(row.free_shipping_threshold) || DEFAULT_SITE_CONFIG.freeShippingThreshold,
    standardShippingFee: Number(row.standard_shipping_fee) || DEFAULT_SITE_CONFIG.standardShippingFee,
    razorpayKeyId: row.razorpay_key_id || DEFAULT_SITE_CONFIG.razorpayKeyId,
    razorpayEnabled: row.razorpay_enabled ?? DEFAULT_SITE_CONFIG.razorpayEnabled,
    maintenanceMode: row.maintenance_mode !== undefined ? Boolean(row.maintenance_mode) : (DEFAULT_SITE_CONFIG.maintenanceMode ?? true),
    maintenanceHeadline: row.maintenance_headline || DEFAULT_SITE_CONFIG.maintenanceHeadline,
    maintenanceMessage: row.maintenance_message || DEFAULT_SITE_CONFIG.maintenanceMessage,
    maintenanceEstimatedReturn: row.maintenance_estimated_return || DEFAULT_SITE_CONFIG.maintenanceEstimatedReturn,
  };
}

/**
 * Maps SiteConfig type to database row
 */
export function mapSiteConfigToRow(config: SiteConfig) {
  return {
    id: 'default',
    store_name: config.storeName,
    phone: config.phone,
    whatsapp_number: config.whatsappNumber,
    email: config.email,
    instagram: config.instagram,
    support_hours: config.supportHours,
    address: config.address,
    marquee_announcement: config.marqueeAnnouncement,
    hero_headline: config.heroHeadline,
    hero_subheadline: config.heroSubheadline,
    promo_code: config.promoCode,
    promo_discount_percent: config.promoDiscountPercent,
    free_shipping_threshold: config.freeShippingThreshold,
    standard_shipping_fee: config.standardShippingFee ?? 99,
    razorpay_key_id: config.razorpayKeyId || null,
    razorpay_enabled: Boolean(config.razorpayEnabled),
    maintenance_mode: Boolean(config.maintenanceMode),
    maintenance_headline: config.maintenanceHeadline || null,
    maintenance_message: config.maintenanceMessage || null,
    maintenance_estimated_return: config.maintenanceEstimatedReturn || null,
    updated_at: new Date().toISOString(),
  };
}

/**
 * Parses maintenance return string to extract target date for timer and display text
 */
export function parseMaintenanceReturn(raw?: string): { targetDate: Date | null; displayText: string; isoString: string } {
  if (!raw) {
    const defaultDate = new Date(Date.now() + 4 * 60 * 60 * 1000);
    return {
      targetDate: defaultDate,
      displayText: 'Back Today at 6:00 PM IST',
      isoString: defaultDate.toISOString(),
    };
  }

  if (raw.includes('||')) {
    const [iso, text] = raw.split('||');
    const d = new Date(iso);
    const valid = !isNaN(d.getTime());
    return {
      targetDate: valid ? d : null,
      displayText: text || iso,
      isoString: valid ? d.toISOString() : '',
    };
  }

  const d = new Date(raw);
  if (!isNaN(d.getTime()) && raw.includes('-')) {
    const formatted = d.toLocaleString('en-IN', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    });
    return {
      targetDate: d,
      displayText: `Reopening ${formatted} IST`,
      isoString: d.toISOString(),
    };
  }

  return {
    targetDate: null,
    displayText: raw,
    isoString: '',
  };
}

// ============================================================================
// DATA ACCESS LAYER WITH SEAMLESS LOCALSTORAGE FALLBACK
// ============================================================================

export async function fetchProductsFromDB(): Promise<Product[]> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data || data.length === 0) {
      if (error) console.warn('[Supabase] Products query error:', error.message);
      // Fallback to local storage or defaults
      const local = localStorage.getItem('djn_products_v11');
      if (local) {
        try {
          const parsed: Product[] = JSON.parse(local);
          const savedIds = new Set(parsed.map((p) => p.id));
          const missing = PRODUCTS.filter((p) => !savedIds.has(p.id));
          return [...parsed, ...missing];
        } catch {
          // ignore
        }
      }
      return PRODUCTS;
    }

    const mapped = data.map(mapRowToProduct);
    const dbIds = new Set(mapped.map((p) => p.id));
    const missing = PRODUCTS.filter((p) => !dbIds.has(p.id));
    const allProducts = [...mapped, ...missing];
    localStorage.setItem('djn_products_v11', JSON.stringify(allProducts));

    return allProducts;
  } catch (err) {
    console.warn('[Supabase] Failed to fetch products, using offline cache:', err);
    const local = localStorage.getItem('djn_products_v11');
    if (local) {
      try {
        const parsed: Product[] = JSON.parse(local);
        const savedIds = new Set(parsed.map((p) => p.id));
        const missing = PRODUCTS.filter((p) => !savedIds.has(p.id));
        return [...parsed, ...missing];
      } catch {
        // ignore
      }
    }
    return PRODUCTS;
  }
}

/**
 * Toggles product availability / in_stock state in Supabase cloud database
 */
export async function toggleProductAvailabilityInDB(id: string, inStock: boolean): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('products')
      .update({
        in_stock: inStock,
        stock_count: inStock ? 999 : 0,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) {
      console.error('[Supabase] Toggle product availability error:', error);
      return false;
    }

    // Sync to local cache
    try {
      const local = localStorage.getItem('djn_products_v11');
      if (local) {
        const parsed: Product[] = JSON.parse(local);
        const updated = parsed.map((p) =>
          p.id === id ? { ...p, inStock, stockCount: inStock ? 999 : 0 } : p
        );
        localStorage.setItem('djn_products_v11', JSON.stringify(updated));
      }
    } catch {
      // ignore
    }

    return true;
  } catch (err) {
    console.error('[Supabase] Failed to toggle product availability:', err);
    return false;
  }
}

export async function upsertProductToDB(product: Product): Promise<boolean> {
  try {
    const row = mapProductToRow(product);
    const { error } = await supabase.from('products').upsert(row);
    if (error) {
      console.error('[Supabase] Upsert product error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase] Failed to upsert product:', err);
    return false;
  }
}

export async function deleteProductFromDB(id: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) {
      console.error('[Supabase] Delete product error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase] Failed to delete product:', err);
    return false;
  }
}

export async function fetchSiteConfigFromDB(): Promise<SiteConfig> {
  try {
    const { data, error } = await supabase
      .from('site_config')
      .select('*')
      .eq('id', 'default')
      .single();

    if (error || !data) {
      if (error) console.warn('[Supabase] SiteConfig query error:', error.message);
      const local = localStorage.getItem('djn_site_config');
      return local ? JSON.parse(local) : DEFAULT_SITE_CONFIG;
    }

    const mapped = mapRowToSiteConfig(data);
    localStorage.setItem('djn_site_config', JSON.stringify(mapped));
    return mapped;
  } catch (err) {
    console.warn('[Supabase] Failed to fetch site config, using offline cache:', err);
    const local = localStorage.getItem('djn_site_config');
    return local ? JSON.parse(local) : DEFAULT_SITE_CONFIG;
  }
}

export async function upsertSiteConfigToDB(config: SiteConfig): Promise<boolean> {
  try {
    const row = mapSiteConfigToRow(config);
    const { error } = await supabase.from('site_config').upsert(row);
    if (error) {
      console.error('[Supabase] Upsert config error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase] Failed to upsert site config:', err);
    return false;
  }
}

export async function fetchOrdersFromDB(): Promise<Order[]> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      if (error) console.warn('[Supabase] Orders query error:', error.message);
      const local = localStorage.getItem('djn_admin_orders');
      return local ? JSON.parse(local) : [];
    }

    const mapped = data.map(mapRowToOrder);
    localStorage.setItem('djn_admin_orders', JSON.stringify(mapped));
    return mapped;
  } catch (err) {
    console.warn('[Supabase] Failed to fetch orders, using offline cache:', err);
    const local = localStorage.getItem('djn_admin_orders');
    return local ? JSON.parse(local) : [];
  }
}

export async function createOrderInDB(order: Order): Promise<boolean> {
  try {
    const row = mapOrderToRow(order);
    const { error } = await supabase.from('orders').insert(row);
    if (error) {
      console.error('[Supabase] Create order error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase] Failed to save order to Supabase:', err);
    return false;
  }
}

/**
 * Fetch orders for a specific authenticated user by their email
 */
export async function fetchUserOrdersFromDB(email: string): Promise<Order[]> {
  try {
    if (!email || !email.trim()) return [];
    const cleanEmail = email.trim().toLowerCase();

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .ilike('customer_email', cleanEmail)
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('[Supabase] Failed to fetch user orders by email:', error.message);
      return [];
    }

    return (data || []).map(mapRowToOrder);
  } catch (err) {
    console.warn('[Supabase] Error fetching user orders:', err);
    return [];
  }
}

/**
 * Sign in using Supabase Google OAuth
 */
export async function signInWithGoogleOAuth(): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, url: data.url };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to initiate Google sign in' };
  }
}

/**
 * Sign out current user
 */
export async function signOutUser(): Promise<boolean> {
  try {
    await supabase.auth.signOut();
    localStorage.removeItem('djn_auth_user');
    return true;
  } catch (err) {
    console.error('[Supabase] Sign out error:', err);
    localStorage.removeItem('djn_auth_user');
    return false;
  }
}

export async function updateOrderStatusInDB(orderId: string, status: Order['status']): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId);
    if (error) {
      console.error('[Supabase] Update order status error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase] Failed to update order status:', err);
    return false;
  }
}

export interface TradeInRequest {
  id: string;
  brand: string;
  model_id: string;
  model_name: string;
  condition: string;
  warranty_seal_intact: boolean;
  has_extra_controller: boolean;
  cash_estimate: number;
  store_credit_estimate: number;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  customer_upi?: string;
  pickup_address: string;
  city?: string;
  pincode?: string;
  photos?: string[];
  status: 'Pending Pickup' | 'Inspected' | 'Completed' | 'Cancelled';
  created_at?: string;
}

export interface RepairRequest {
  id: string;
  console_type: string;
  issue_id: string;
  issue_title: string;
  estimated_cost: number;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  pickup_address: string;
  city?: string;
  pincode?: string;
  photos?: string[];
  notes?: string;
  status: 'Request Received' | 'In Repair' | 'Tested' | 'Delivered' | 'Cancelled';
  created_at?: string;
}

export const SELL_REPAIR_BUCKET = 'sell and repair request';

/**
 * Compresses an image client-side to WebP format for fast uploads & low bandwidth
 */
export async function compressImageToWebP(
  file: File,
  maxWidth = 1400,
  maxHeight = 1400,
  quality = 0.82
): Promise<Blob> {
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/')) {
      resolve(file);
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let width = img.width;
      let height = img.height;

      if (width > maxWidth || height > maxHeight) {
        if (width / height > maxWidth / maxHeight) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            resolve(file);
          }
        },
        'image/webp',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

/**
 * Uploads 3-5 product photos to the Supabase Storage bucket 'sell and repair request'
 */
export async function uploadRequestPhotos(
  files: File[],
  category: 'sell' | 'repair',
  requestId: string,
  onProgress?: (progress: { current: number; total: number; percent: number }) => void
): Promise<string[]> {
  const uploadedUrls: string[] = [];
  const total = files.length;

  for (let i = 0; i < total; i++) {
    const file = files[i];
    const compressedBlob = await compressImageToWebP(file);
    const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_').toLowerCase();
    const extension = compressedBlob.type === 'image/webp' ? 'webp' : 'jpg';
    const storagePath = `${category}/${requestId}/${Date.now()}_${i + 1}_${cleanFileName.replace(/\.[^/.]+$/, '')}.${extension}`;

    const { error } = await supabase.storage
      .from(SELL_REPAIR_BUCKET)
      .upload(storagePath, compressedBlob, {
        contentType: compressedBlob.type || 'image/webp',
        upsert: true,
      });

    if (error) {
      console.error(`[Supabase Storage] Error uploading ${file.name}:`, error);
      throw new Error(`Upload failed for "${file.name}": ${error.message}`);
    }

    const { data: publicUrlData } = supabase.storage
      .from(SELL_REPAIR_BUCKET)
      .getPublicUrl(storagePath);

    if (publicUrlData?.publicUrl) {
      uploadedUrls.push(publicUrlData.publicUrl);
    }

    if (onProgress) {
      onProgress({
        current: i + 1,
        total,
        percent: Math.round(((i + 1) / total) * 100),
      });
    }
  }

  return uploadedUrls;
}

export async function submitTradeInRequestToDB(tradeInData: {
  id: string;
  brand: string;
  modelId: string;
  modelName: string;
  condition: string;
  warrantySealIntact: boolean;
  hasExtraController: boolean;
  cashEstimate: number;
  storeCreditEstimate: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerUpi?: string;
  pickupAddress: string;
  city?: string;
  pincode?: string;
  photos?: string[];
}): Promise<boolean> {
  try {
    // 1. First attempt: Full payload with new columns
    const fullPayload: any = {
      id: tradeInData.id,
      brand: tradeInData.brand,
      model_id: tradeInData.modelId,
      model_name: tradeInData.modelName,
      condition: tradeInData.condition,
      warranty_seal_intact: tradeInData.warrantySealIntact,
      has_extra_controller: tradeInData.hasExtraController,
      cash_estimate: tradeInData.cashEstimate,
      store_credit_estimate: tradeInData.storeCreditEstimate,
      customer_name: tradeInData.customerName,
      customer_phone: tradeInData.customerPhone,
      customer_email: tradeInData.customerEmail || null,
      customer_upi: tradeInData.customerUpi || null,
      pickup_address: tradeInData.pickupAddress,
      city: tradeInData.city || null,
      pincode: tradeInData.pincode || null,
      photos: tradeInData.photos || [],
      status: 'Pending Pickup',
      created_at: new Date().toISOString(),
    };

    const { error: fullError } = await supabase.from('trade_in_requests').insert(fullPayload);

    if (!fullError) {
      return true;
    }

    // 2. If new columns do not exist yet in DB schema, fallback to base schema
    console.warn('[Supabase] Full trade-in insert returned error, retrying base schema:', fullError.message);
    const basePayload = {
      id: tradeInData.id,
      brand: tradeInData.brand,
      model_id: tradeInData.modelId,
      model_name: tradeInData.modelName,
      condition: tradeInData.condition,
      warranty_seal_intact: tradeInData.warrantySealIntact,
      has_extra_controller: tradeInData.hasExtraController,
      cash_estimate: tradeInData.cashEstimate,
      store_credit_estimate: tradeInData.storeCreditEstimate,
      customer_name: tradeInData.customerName,
      customer_phone: tradeInData.customerPhone,
      customer_upi: tradeInData.customerUpi || null,
      pickup_address: tradeInData.city || tradeInData.pincode
        ? `${tradeInData.pickupAddress}, ${tradeInData.city || ''} - ${tradeInData.pincode || ''}`
        : tradeInData.pickupAddress,
      status: 'Pending Pickup',
      created_at: new Date().toISOString(),
    };

    const { error: baseError } = await supabase.from('trade_in_requests').insert(basePayload);
    if (baseError) {
      console.error('[Supabase] Trade-in base insert error:', baseError);
      return false;
    }

    return true;
  } catch (err) {
    console.error('[Supabase] Failed to submit trade-in request:', err);
    return false;
  }
}

export async function submitRepairRequestToDB(repairData: {
  id: string;
  consoleType: string;
  issueId: string;
  issueTitle: string;
  estimatedCost: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  pickupAddress: string;
  city?: string;
  pincode?: string;
  photos?: string[];
  notes?: string;
}): Promise<boolean> {
  try {
    // 1. First attempt: Full payload with new columns
    const fullPayload: any = {
      id: repairData.id,
      console_type: repairData.consoleType,
      issue_id: repairData.issueId,
      issue_title: repairData.issueTitle,
      estimated_cost: repairData.estimatedCost,
      customer_name: repairData.customerName,
      customer_phone: repairData.customerPhone,
      customer_email: repairData.customerEmail || null,
      pickup_address: repairData.pickupAddress,
      city: repairData.city || null,
      pincode: repairData.pincode || null,
      photos: repairData.photos || [],
      notes: repairData.notes || null,
      status: 'Request Received',
      created_at: new Date().toISOString(),
    };

    const { error: fullError } = await supabase.from('repair_requests').insert(fullPayload);

    if (!fullError) {
      return true;
    }

    // 2. If new columns do not exist yet in DB schema, fallback to base schema
    console.warn('[Supabase] Full repair insert returned error, retrying base schema:', fullError.message);
    const basePayload = {
      id: repairData.id,
      console_type: repairData.consoleType,
      issue_id: repairData.issueId,
      issue_title: repairData.issueTitle,
      estimated_cost: repairData.estimatedCost,
      customer_name: repairData.customerName,
      customer_phone: repairData.customerPhone,
      pickup_address: repairData.city || repairData.pincode
        ? `${repairData.pickupAddress}, ${repairData.city || ''} - ${repairData.pincode || ''}`
        : repairData.pickupAddress,
      notes: repairData.notes || null,
      status: 'Request Received',
      created_at: new Date().toISOString(),
    };

    const { error: baseError } = await supabase.from('repair_requests').insert(basePayload);
    if (baseError) {
      console.error('[Supabase] Repair base insert error:', baseError);
      return false;
    }

    return true;
  } catch (err) {
    console.error('[Supabase] Failed to submit repair request:', err);
    return false;
  }
}

/**
 * Admin: Fetch all Trade-In / Sell requests from Supabase
 */
export async function fetchTradeInRequestsFromDB(): Promise<TradeInRequest[]> {
  try {
    const { data, error } = await supabase
      .from('trade_in_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[Supabase] Failed to fetch trade-in requests:', error);
      return [];
    }

    return (data || []).map((row: any) => ({
      id: row.id,
      brand: row.brand,
      model_id: row.model_id,
      model_name: row.model_name,
      condition: row.condition,
      warranty_seal_intact: Boolean(row.warranty_seal_intact),
      has_extra_controller: Boolean(row.has_extra_controller),
      cash_estimate: Number(row.cash_estimate) || 0,
      store_credit_estimate: Number(row.store_credit_estimate) || 0,
      customer_name: row.customer_name,
      customer_phone: row.customer_phone,
      customer_email: row.customer_email || undefined,
      customer_upi: row.customer_upi || undefined,
      pickup_address: row.pickup_address,
      city: row.city || undefined,
      pincode: row.pincode || undefined,
      photos: Array.isArray(row.photos) ? row.photos : [],
      status: row.status || 'Pending Pickup',
      created_at: row.created_at,
    }));
  } catch (err) {
    console.error('[Supabase] Error in fetchTradeInRequestsFromDB:', err);
    return [];
  }
}

/**
 * Admin: Update Trade-In request status
 */
export async function updateTradeInStatusInDB(id: string, status: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('trade_in_requests')
      .update({ status })
      .eq('id', id);

    if (error) {
      console.error('[Supabase] Failed to update trade-in status:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase] Error updating trade-in status:', err);
    return false;
  }
}

/**
 * Extracts storage object path from a Supabase Storage public URL
 * e.g. "https://...supabase.co/storage/v1/object/public/sell%20and%20repair%20request/sell/DJN-SELL-123/img.webp"
 * -> "sell/DJN-SELL-123/img.webp"
 */
export function extractStoragePathFromUrl(url: string, bucket: string = SELL_REPAIR_BUCKET): string | null {
  if (!url || typeof url !== 'string') return null;
  try {
    const decodedUrl = decodeURIComponent(url);
    const bucketToken = `/${bucket}/`;
    const idx = decodedUrl.indexOf(bucketToken);
    if (idx !== -1) {
      return decodedUrl.slice(idx + bucketToken.length).split('?')[0];
    }
    const encodedBucket = encodeURIComponent(bucket);
    const encodedToken = `/${encodedBucket}/`;
    const encIdx = url.indexOf(encodedToken);
    if (encIdx !== -1) {
      return decodeURIComponent(url.slice(encIdx + encodedToken.length)).split('?')[0];
    }
  } catch (e) {
    console.warn('[Supabase Storage] Error parsing storage path from URL:', e);
  }
  return null;
}

/**
 * Removes all uploaded photos belonging to a request from the 'sell and repair request' bucket.
 */
export async function deleteRequestPhotosFromStorage(
  category: 'sell' | 'repair',
  requestId: string,
  photoUrls: string[] = []
): Promise<number> {
  let deletedCount = 0;
  const pathsToDelete = new Set<string>();

  // 1. Try listing files in the folder (e.g. sell/DJN-SELL-123)
  try {
    const folder = `${category}/${requestId}`;
    const { data: list, error: listError } = await supabase.storage
      .from(SELL_REPAIR_BUCKET)
      .list(folder);

    if (!listError && Array.isArray(list) && list.length > 0) {
      for (const item of list) {
        if (item.name) {
          pathsToDelete.add(`${folder}/${item.name}`);
        }
      }
    }
  } catch (err) {
    console.warn('[Supabase Storage] Error listing folder for delete:', err);
  }

  // 2. Parse any explicit URLs provided
  if (Array.isArray(photoUrls)) {
    for (const url of photoUrls) {
      const path = extractStoragePathFromUrl(url, SELL_REPAIR_BUCKET);
      if (path) {
        pathsToDelete.add(path);
      }
    }
  }

  // 3. Batch remove from Supabase Storage
  if (pathsToDelete.size > 0) {
    try {
      const fileList = Array.from(pathsToDelete);
      const { error } = await supabase.storage
        .from(SELL_REPAIR_BUCKET)
        .remove(fileList);

      if (!error) {
        deletedCount = fileList.length;
        console.log(`[Supabase Storage] Deleted ${deletedCount} photos for ${requestId}:`, fileList);
      } else {
        console.warn(`[Supabase Storage] Partial or failed delete for ${requestId}:`, error);
      }
    } catch (err) {
      console.error(`[Supabase Storage] Error removing photos for ${requestId}:`, err);
    }
  }

  return deletedCount;
}

/**
 * Purge photos for a Trade-in / Sell request (from storage and reset DB column)
 */
export async function purgeTradeInPhotos(requestId: string, photoUrls: string[] = []): Promise<boolean> {
  try {
    // 1. Delete from storage
    await deleteRequestPhotosFromStorage('sell', requestId, photoUrls);

    // 2. Clear photos column in database
    const { error } = await supabase
      .from('trade_in_requests')
      .update({ photos: [] })
      .eq('id', requestId);

    if (error) {
      console.error('[Supabase] Error clearing trade-in photos column:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('[Supabase] Error purging trade-in photos:', err);
    return false;
  }
}

/**
 * Purge photos for a Repair request (from storage and reset DB column)
 */
export async function purgeRepairPhotos(requestId: string, photoUrls: string[] = []): Promise<boolean> {
  try {
    // 1. Delete from storage
    await deleteRequestPhotosFromStorage('repair', requestId, photoUrls);

    // 2. Clear photos column in database
    const { error } = await supabase
      .from('repair_requests')
      .update({ photos: [] })
      .eq('id', requestId);

    if (error) {
      console.error('[Supabase] Error clearing repair photos column:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('[Supabase] Error purging repair photos:', err);
    return false;
  }
}

/**
 * Auto-purges uploaded photos older than 10 days OR for requests that are completed / cancelled / delivered
 */
export async function autoPurgeExpiredOrCompletedPhotos(
  maxAgeDays: number = 10
): Promise<{ tradeInsPurged: number; repairsPurged: number }> {
  let tradeInsPurged = 0;
  let repairsPurged = 0;

  try {
    const cutoffDate = new Date(Date.now() - maxAgeDays * 24 * 60 * 60 * 1000).toISOString();

    // 1. Check Trade-In requests
    const { data: tradeIns, error: tradeErr } = await supabase
      .from('trade_in_requests')
      .select('id, photos, status, created_at');

    if (!tradeErr && Array.isArray(tradeIns)) {
      const toPurge = tradeIns.filter((it) => {
        const hasPhotos = Array.isArray(it.photos) && it.photos.length > 0;
        if (!hasPhotos) return false;

        const isExpired = it.created_at && it.created_at < cutoffDate;
        const isCompleted = ['Completed', 'Payout Completed', 'Trade-in Completed', 'Cancelled'].includes(it.status);
        return isExpired || isCompleted;
      });

      for (const item of toPurge) {
        const ok = await purgeTradeInPhotos(item.id, item.photos);
        if (ok) tradeInsPurged++;
      }
    }

    // 2. Check Repair requests
    const { data: repairs, error: repairErr } = await supabase
      .from('repair_requests')
      .select('id, photos, status, created_at');

    if (!repairErr && Array.isArray(repairs)) {
      const toPurge = repairs.filter((it) => {
        const hasPhotos = Array.isArray(it.photos) && it.photos.length > 0;
        if (!hasPhotos) return false;

        const isExpired = it.created_at && it.created_at < cutoffDate;
        const isCompleted = ['Delivered', 'Delivered & Closed', 'Completed', 'Cancelled'].includes(it.status);
        return isExpired || isCompleted;
      });

      for (const item of toPurge) {
        const ok = await purgeRepairPhotos(item.id, item.photos);
        if (ok) repairsPurged++;
      }
    }

    if (tradeInsPurged > 0 || repairsPurged > 0) {
      console.log(`[Auto-Purge] Cleaned photos for ${tradeInsPurged} trade-ins and ${repairsPurged} repairs.`);
    }
  } catch (err) {
    console.error('[Supabase] Error running auto-purge for expired photos:', err);
  }

  return { tradeInsPurged, repairsPurged };
}

/**
 * Admin: Delete Trade-In request (and purges any associated photos)
 */
export async function deleteTradeInRequestFromDB(id: string): Promise<boolean> {
  try {
    // Purge associated photos from storage first
    await deleteRequestPhotosFromStorage('sell', id);

    const { error } = await supabase
      .from('trade_in_requests')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[Supabase] Failed to delete trade-in request:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase] Error deleting trade-in request:', err);
    return false;
  }
}

/**
 * Admin: Fetch all Repair requests from Supabase
 */
export async function fetchRepairRequestsFromDB(): Promise<RepairRequest[]> {
  try {
    const { data, error } = await supabase
      .from('repair_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[Supabase] Failed to fetch repair requests:', error);
      return [];
    }

    return (data || []).map((row: any) => ({
      id: row.id,
      console_type: row.console_type,
      issue_id: row.issue_id,
      issue_title: row.issue_title,
      estimated_cost: Number(row.estimated_cost) || 0,
      customer_name: row.customer_name,
      customer_phone: row.customer_phone,
      customer_email: row.customer_email || undefined,
      pickup_address: row.pickup_address,
      city: row.city || undefined,
      pincode: row.pincode || undefined,
      photos: Array.isArray(row.photos) ? row.photos : [],
      notes: row.notes || undefined,
      status: row.status || 'Request Received',
      created_at: row.created_at,
    }));
  } catch (err) {
    console.error('[Supabase] Error in fetchRepairRequestsFromDB:', err);
    return [];
  }
}

/**
 * Admin: Update Repair request status
 */
export async function updateRepairStatusInDB(id: string, status: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('repair_requests')
      .update({ status })
      .eq('id', id);

    if (error) {
      console.error('[Supabase] Failed to update repair status:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase] Error updating repair status:', err);
    return false;
  }
}

/**
 * Admin: Delete Repair request (and purges any associated photos)
 */
export async function deleteRepairRequestFromDB(id: string): Promise<boolean> {
  try {
    // Purge associated photos from storage first
    await deleteRequestPhotosFromStorage('repair', id);

    const { error } = await supabase
      .from('repair_requests')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[Supabase] Failed to delete repair request:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase] Error deleting repair request:', err);
    return false;
  }
}

/**
 * Maps database row to TradeInRequest type
 */
export function mapTradeInRow(row: any): TradeInRequest {
  return {
    id: row.id,
    brand: row.brand,
    model_id: row.model_id,
    model_name: row.model_name,
    condition: row.condition,
    warranty_seal_intact: Boolean(row.warranty_seal_intact),
    has_extra_controller: Boolean(row.has_extra_controller),
    cash_estimate: Number(row.cash_estimate) || 0,
    store_credit_estimate: Number(row.store_credit_estimate) || 0,
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    customer_email: row.customer_email || undefined,
    customer_upi: row.customer_upi || undefined,
    pickup_address: row.pickup_address,
    city: row.city || undefined,
    pincode: row.pincode || undefined,
    photos: Array.isArray(row.photos) ? row.photos : [],
    status: row.status || 'Pending Pickup',
    created_at: row.created_at,
  };
}

/**
 * Maps database row to RepairRequest type
 */
export function mapRepairRow(row: any): RepairRequest {
  return {
    id: row.id,
    console_type: row.console_type,
    issue_id: row.issue_id,
    issue_title: row.issue_title,
    estimated_cost: Number(row.estimated_cost) || 0,
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    customer_email: row.customer_email || undefined,
    pickup_address: row.pickup_address,
    city: row.city || undefined,
    pincode: row.pincode || undefined,
    photos: Array.isArray(row.photos) ? row.photos : [],
    notes: row.notes || undefined,
    status: row.status || 'Request Received',
    created_at: row.created_at,
  };
}

/**
 * Customer / User: Fetch trade-in requests for a user by email or by booking IDs
 */
export async function fetchUserTradeInRequestsFromDB(
  email?: string,
  requestIds: string[] = []
): Promise<TradeInRequest[]> {
  try {
    const results: TradeInRequest[] = [];
    const seenIds = new Set<string>();

    const cleanEmail = (email || '').trim().toLowerCase();

    // 1. Fetch by customer_email
    if (cleanEmail) {
      const { data, error } = await supabase
        .from('trade_in_requests')
        .select('*')
        .ilike('customer_email', cleanEmail)
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        for (const row of data) {
          if (!seenIds.has(row.id)) {
            seenIds.add(row.id);
            results.push(mapTradeInRow(row));
          }
        }
      }
    }

    // 2. Fetch by request IDs (e.g. from localStorage)
    if (requestIds.length > 0) {
      const missingIds = requestIds.filter((id) => !seenIds.has(id));
      if (missingIds.length > 0) {
        const { data, error } = await supabase
          .from('trade_in_requests')
          .select('*')
          .in('id', missingIds);

        if (!error && Array.isArray(data)) {
          for (const row of data) {
            if (!seenIds.has(row.id)) {
              seenIds.add(row.id);
              results.push(mapTradeInRow(row));
            }
          }
        }
      }
    }

    return results;
  } catch (err) {
    console.error('[Supabase] Error fetching user trade-in requests:', err);
    return [];
  }
}

/**
 * Customer / User: Fetch repair requests for a user by email or by booking IDs
 */
export async function fetchUserRepairRequestsFromDB(
  email?: string,
  requestIds: string[] = []
): Promise<RepairRequest[]> {
  try {
    const results: RepairRequest[] = [];
    const seenIds = new Set<string>();

    const cleanEmail = (email || '').trim().toLowerCase();

    // 1. Fetch by customer_email
    if (cleanEmail) {
      const { data, error } = await supabase
        .from('repair_requests')
        .select('*')
        .ilike('customer_email', cleanEmail)
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        for (const row of data) {
          if (!seenIds.has(row.id)) {
            seenIds.add(row.id);
            results.push(mapRepairRow(row));
          }
        }
      }
    }

    // 2. Fetch by request IDs (e.g. from localStorage)
    if (requestIds.length > 0) {
      const missingIds = requestIds.filter((id) => !seenIds.has(id));
      if (missingIds.length > 0) {
        const { data, error } = await supabase
          .from('repair_requests')
          .select('*')
          .in('id', missingIds);

        if (!error && Array.isArray(data)) {
          for (const row of data) {
            if (!seenIds.has(row.id)) {
              seenIds.add(row.id);
              results.push(mapRepairRow(row));
            }
          }
        }
      }
    }

    return results;
  } catch (err) {
    console.error('[Supabase] Error fetching user repair requests:', err);
    return [];
  }
}

/**
 * Customer / User: Lookup any request by ID (sell or repair)
 */
export async function lookupRequestById(
  id: string
): Promise<{ type: 'trade_in' | 'repair'; data: TradeInRequest | RepairRequest } | null> {
  try {
    const cleanId = id.trim().toUpperCase();
    if (!cleanId) return null;

    if (cleanId.startsWith('DJN-SELL') || cleanId.includes('SELL')) {
      const { data } = await supabase.from('trade_in_requests').select('*').eq('id', cleanId).maybeSingle();
      if (data) return { type: 'trade_in', data: mapTradeInRow(data) };
    } else if (cleanId.startsWith('DJN-FIX') || cleanId.includes('FIX')) {
      const { data } = await supabase.from('repair_requests').select('*').eq('id', cleanId).maybeSingle();
      if (data) return { type: 'repair', data: mapRepairRow(data) };
    } else {
      const { data: tData } = await supabase.from('trade_in_requests').select('*').eq('id', cleanId).maybeSingle();
      if (tData) return { type: 'trade_in', data: mapTradeInRow(tData) };

      const { data: rData } = await supabase.from('repair_requests').select('*').eq('id', cleanId).maybeSingle();
      if (rData) return { type: 'repair', data: mapRepairRow(rData) };
    }

    return null;
  } catch (err) {
    console.error('[Supabase] Error looking up request by id:', err);
    return null;
  }
}

/**
 * Computes SHA-256 hash using the Web Crypto API
 */
export async function hashPassword(plain: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Verifies admin credentials against Supabase admin_users table,
 * with graceful fallback to custom storage or secure default.
 */
export async function verifyAdminCredentials(
  usernameInput: string,
  passwordInput: string
): Promise<{ success: boolean; user?: string; role?: string; message?: string }> {
  const cleanUsername = usernameInput.trim().toLowerCase();
  const cleanPassword = passwordInput.trim();

  if (!cleanUsername || !cleanPassword) {
    return { success: false, message: 'Please enter both username and password' };
  }

  const inputHash = await hashPassword(cleanPassword);

  // 1. Try secure database RPC if available
  try {
    const { data, error } = await (supabase as any).rpc('verify_admin_login', {
      p_username: cleanUsername,
      p_hash: inputHash,
    });
    if (!error && data && data.success) {
      return {
        success: true,
        user: data.user,
        role: data.role || 'superadmin',
      };
    }
  } catch (err) {
    // Continue to standard verification
  }

  // 2. Query Supabase admin_users table (if read permissions exist)
  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('*')
      .ilike('username', cleanUsername)
      .limit(1);

    if (!error && data && data.length > 0) {
      const user = data[0];
      const match =
        user.password_hash === cleanPassword ||
        user.password_hash === inputHash;

      if (match) {
        // Record last login
        supabase
          .from('admin_users')
          .update({ last_login: new Date().toISOString() })
          .eq('id', user.id)
          .then(() => {}, () => {});

        return {
          success: true,
          user: user.username,
          role: user.role || 'superadmin',
        };
      } else {
        return { success: false, message: 'Invalid password. Please check your credentials.' };
      }
    }
  } catch (err) {
    // Continue to hash verification
  }

  // 3. Cryptographic SHA-256 hash verification (zero plain text credentials stored in codebase)
  const SECURE_ADMIN_HASHES: Record<string, { hash: string; role: string; user: string }> = {
    admin: {
      hash: 'd9fe582e7a47be0fdef8679f2a732521296a8aa2b266d07b78e6f0d469efd131',
      role: 'superadmin',
      user: 'admin',
    },
    djntech: {
      hash: 'd9fe582e7a47be0fdef8679f2a732521296a8aa2b266d07b78e6f0d469efd131',
      role: 'superadmin',
      user: 'admin',
    },
    'djntechofficial@gmail.com': {
      hash: 'd9fe582e7a47be0fdef8679f2a732521296a8aa2b266d07b78e6f0d469efd131',
      role: 'admin',
      user: 'admin',
    },
    aa: {
      hash: '34ff3bb3732ca5436824c18fc789ff0507ae31807ca3f782b7d7740235d5d719',
      role: 'admin',
      user: 'aa',
    },
  };

  const account = SECURE_ADMIN_HASHES[cleanUsername];
  if (account && account.hash === inputHash) {
    return { success: true, user: account.user, role: account.role };
  }

  return { success: false, message: 'Invalid username or password. Access denied.' };
}

/**
 * Updates or creates admin credentials in Supabase admin_users table
 */
export async function updateAdminCredentials(
  newUsername: string,
  newPassword: string
): Promise<{ success: boolean; message?: string }> {
  const cleanUsername = newUsername.trim().toLowerCase();
  const cleanPassword = newPassword.trim();

  if (cleanUsername.length < 3) {
    return { success: false, message: 'Username must be at least 3 characters' };
  }
  if (cleanPassword.length < 6) {
    return { success: false, message: 'Password must be at least 6 characters' };
  }

  const passwordHash = await hashPassword(cleanPassword);

  // Sync locally first
  localStorage.setItem(
    'djn_admin_custom_creds',
    JSON.stringify({ username: cleanUsername, passwordHash, updatedAt: new Date().toISOString() })
  );

  try {
    const { error } = await supabase.from('admin_users').upsert(
      {
        username: cleanUsername,
        password_hash: passwordHash,
        role: 'superadmin',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'username' }
    );

    if (error) {
      console.warn('[Supabase] Failed to upsert admin credentials:', error);
      return { success: true, message: 'Credentials updated locally (database table pending sync)' };
    }

    return { success: true, message: 'Credentials successfully synced to database' };
  } catch (err) {
    console.warn('[Supabase] Credential update error:', err);
    return { success: true, message: 'Credentials updated locally' };
  }
}

/**
 * Fetch the authenticated user's assigned role from public.users table or RPC
 */
export async function fetchCurrentUserRole(email?: string): Promise<UserRole> {
  const cleanEmail = (email || '').trim().toLowerCase();

  // 1. Try secure RPC function if available
  try {
    const { data, error } = await (supabase as any).rpc('get_current_user_role');
    if (!error && data && ['admin', 'superadmin', 'staff', 'customer'].includes(data)) {
      return data as UserRole;
    }
  } catch (err) {
    // Continue to direct query
  }

  // 2. Query public.users table by email
  if (cleanEmail) {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('role')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (!error && data?.role) {
        return data.role as UserRole;
      }
    } catch (err) {
      console.warn('[Supabase] Failed to fetch user role by email:', err);
    }
  }

  // 3. Fallback check for known authorized admin emails during offline/transition
  const HARDCODED_SUPERADMIN_EMAILS = [
    'adrashyadav343@gmail.com',
    'adarshyadav343@gmail.com',
  ];
  if (cleanEmail && HARDCODED_SUPERADMIN_EMAILS.includes(cleanEmail)) {
    return 'superadmin';
  }

  const HARDCODED_ADMIN_EMAILS = [
    'djntechofficial@gmail.com',
    'adrashyadav07o8@gmail.com',
    'yadavkajal3279@gmail.com',
  ];
  if (cleanEmail && HARDCODED_ADMIN_EMAILS.includes(cleanEmail)) {
    return 'admin';
  }

  return 'customer';
}

/**
 * Fetch all users with their assigned roles (Admin only)
 */
export async function fetchAllUsers(): Promise<UserRoleRecord[]> {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('[Supabase] Failed to fetch users:', error);
      return [];
    }

    return (data || []).map((u: any) => ({
      id: u.id,
      email: u.email,
      role: u.role || 'customer',
      fullName: u.full_name || u.email?.split('@')[0],
      avatarUrl: u.avatar_url,
      createdAt: u.created_at,
      updatedAt: u.updated_at,
    }));
  } catch (err) {
    console.error('[Supabase] fetchAllUsers error:', err);
    return [];
  }
}

/**
 * Update a user's role (Admin only)
 */
export async function updateUserRole(userId: string, newRole: UserRole): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('users')
      .update({ role: newRole, updated_at: new Date().toISOString() })
      .eq('id', userId);

    if (error) {
      console.error('[Supabase] Failed to update user role:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase] updateUserRole error:', err);
    return false;
  }
}

/**
 * Assign role to a Gmail / email address directly (Admin only)
 */
export async function assignUserRoleByEmail(
  email: string,
  role: UserRole,
  fullName?: string
): Promise<{ success: boolean; message: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, message: 'Please provide a valid email address.' };
  }

  try {
    const { error } = await supabase.from('users').upsert(
      {
        email: cleanEmail,
        role,
        full_name: fullName || cleanEmail.split('@')[0],
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'email' }
    );

    if (error) {
      return { success: false, message: error.message };
    }
    return { success: true, message: `Successfully assigned role "${role}" to ${cleanEmail}` };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Database error occurred.' };
  }
}

/**
 * Maps database row to GoogleReview
 */
export function mapRowToGoogleReview(row: any): GoogleReview {
  return {
    id: row.id,
    authorName: row.author_name || 'Customer',
    authorLocation: row.author_location || 'Mumbai',
    authorAvatarColor: row.author_avatar_color || '#4285F4',
    authorAvatarUrl: row.author_avatar_url || undefined,
    isLocalGuide: Boolean(row.is_local_guide),
    guideReviewsCount: Number(row.guide_reviews_count) || undefined,
    rating: Number(row.rating) || 5,
    relativeTime: row.relative_time || 'Recent',
    text: row.text || '',
    categoryTag: row.category_tag || 'Verified Customer',
    helpfulCount: Number(row.helpful_count) || 0,
    photos: Array.isArray(row.photos)
      ? row.photos.filter((p: string) => typeof p === 'string' && !p.includes('googleusercontent.com/grass-cs/'))
      : [],
    ownerReply: row.owner_reply || undefined,
  };
}

/**
 * Fetch Google Reviews stored in Supabase
 */
export async function fetchGoogleReviewsFromDB(): Promise<GoogleReview[]> {
  try {
    const { data, error } = await supabase
      .from('google_reviews')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data || data.length === 0) {
      return [];
    }

    return data.map(mapRowToGoogleReview);
  } catch (err) {
    console.warn('[Supabase] fetchGoogleReviewsFromDB fallback:', err);
    return [];
  }
}

/**
 * Insert or update a Google Review in Supabase
 */
export async function upsertGoogleReviewToDB(review: GoogleReview): Promise<boolean> {
  try {
    const { error } = await supabase.from('google_reviews').upsert(
      {
        id: review.id,
        author_name: review.authorName,
        author_location: review.authorLocation,
        author_avatar_color: review.authorAvatarColor,
        author_avatar_url: review.authorAvatarUrl || null,
        rating: review.rating,
        relative_time: review.relativeTime,
        text: review.text,
        category_tag: review.categoryTag,
        helpful_count: review.helpfulCount,
        photos: review.photos || [],
        owner_reply: review.ownerReply || null,
        is_local_guide: review.isLocalGuide || false,
        guide_reviews_count: review.guideReviewsCount || 0,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (error) {
      console.error('[Supabase] upsertGoogleReviewToDB error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase] upsertGoogleReviewToDB exception:', err);
    return false;
  }
}


