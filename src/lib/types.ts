export type UserRole = "customer" | "admin";

export type DepartmentKey =
  | "executive"
  | "brand_marketing"
  | "tech_support"
  | "inventory_dispatch"
  | "finance_accounts";

export type StaffCapability =
  | "overview"
  | "analytics"
  | "website"
  | "products"
  | "inventory"
  | "orders_dispatch"
  | "orders_finance"
  | "orders_read"
  | "customers"
  | "coupons"
  | "reviews"
  | "enquiries"
  | "settings"
  | "export_inventory"
  | "export_finance"
  | "staff_manage";

export interface User {
  id: string;
  email: string;
  phone: string | null;
  full_name: string;
  role: UserRole;
  department?: DepartmentKey | null;
  job_title?: string;
  reports_to_email?: string;
  capabilities?: StaffCapability[];
  email_verified: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StaffProfile {
  user_id: string;
  email: string;
  full_name: string;
  role: UserRole;
  department: DepartmentKey;
  job_title: string;
  reports_to_email: string;
  custom_permissions: StaffCapability[];
  notes: string;
  is_active: boolean;
  last_seen_at: string;
  created_at: string;
}

export interface TeamMessage {
  id: string;
  channel: string;
  sender_user_id: string;
  sender_name: string;
  sender_email: string;
  sender_department: DepartmentKey;
  recipient_email: string;
  subject: string;
  body: string;
  priority: "normal" | "urgent" | "handoff";
  is_pinned: boolean;
  created_at: string;
}

export interface StaffTask {
  id: string;
  title: string;
  description: string;
  department: DepartmentKey;
  assigned_to_email: string;
  created_by_email: string;
  priority: "low" | "normal" | "high";
  status: "open" | "in_progress" | "done";
  due_date: string;
  created_at: string;
  updated_at: string;
}

export interface StaffActivityLog {
  id: string;
  actor_email: string;
  actor_name: string;
  department: string;
  action: string;
  target: string;
  details: string;
  created_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  full_name: string;
  phone: string;
  house_flat: string;
  street_locality: string;
  landmark: string | null;
  city: string;
  state: string;
  pin_code: string;
  country: string;
  is_default: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  image_url: string;
  type: "collection" | "occasion" | "heritage";
  sort_order: number;
  is_active: boolean;
}

export type ImageViewType =
  | "main"
  | "alternate"
  | "side"
  | "top"
  | "sole"
  | "detail"
  | "lifestyle";

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_text: string;
  view_type: ImageViewType;
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  colour_name: string;
  colour_hex: string;
  size: string;
  sku_variant: string;
  stock_quantity: number;
  low_stock_threshold: number;
  is_active: boolean;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  short_description: string;
  description: string;
  craftsmanship_details: string;
  material_care: string;
  size_fit_notes: string;
  category_id: string | null;
  selling_price_inr: number;
  original_price_inr: number | null;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new_arrival: boolean;
  is_available: boolean;
  is_demo: boolean;
  seo_title: string;
  seo_description: string;
  published_at: string;
  created_at: string;
  updated_at: string;
}

export interface ProductWithDetails extends Product {
  category_name: string | null;
  category_slug: string | null;
  images: ProductImage[];
  variants: ProductVariant[];
  collections: { id: string; slug: string; name: string; type: string }[];
  avg_rating: number;
  review_count: number;
  total_stock: number;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_inr: number;
  max_discount_inr: number | null;
  first_order_only: boolean;
  usage_limit: number | null;
  used_count: number;
  product_id: string | null;
  collection_id: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export const ORDER_STATUSES = [
  "Order Placed",
  "Payment Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
  "Return Requested",
  "Refunded",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface ShippingAddressSnapshot {
  full_name: string;
  phone: string;
  email: string;
  house_flat: string;
  street_locality: string;
  landmark?: string;
  city: string;
  state: string;
  pin_code: string;
  country: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  product_name: string;
  product_slug: string;
  colour_name: string;
  size: string;
  unit_price_inr: number;
  quantity: number;
  line_total_inr: number;
  image_url: string;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  status: string;
  note: string;
  changed_by: string;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: ShippingAddressSnapshot;
  billing_address: ShippingAddressSnapshot | null;
  delivery_method: "standard" | "express" | "cod";
  payment_method: "youpi" | "cod";
  payment_status: "pending" | "paid" | "failed" | "refunded";
  order_status: OrderStatus;
  subtotal_inr: number;
  discount_inr: number;
  shipping_inr: number;
  total_inr: number;
  coupon_code: string | null;
  gift_message: string | null;
  gift_packaging: boolean;
  tracking_number: string | null;
  shipping_partner: string | null;
  tracking_url: string | null;
  payment_utr?: string | null;
  payment_ref?: string | null;
  payment_gateway_status?: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  history?: OrderStatusHistory[];
}

export interface Review {
  id: string;
  product_id: string;
  product_name?: string;
  user_id: string | null;
  order_id: string | null;
  customer_name: string;
  rating: number;
  review_text: string;
  photo_url: string | null;
  is_verified_purchase: boolean;
  status: "pending" | "approved" | "rejected" | "hidden";
  admin_reply: string | null;
  created_at: string;
}

export interface ContactEnquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  order_number: string | null;
  subject: string;
  message: string;
  status: "new" | "in_progress" | "resolved";
  created_at: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface InstagramPost {
  id: string;
  image_url: string;
  caption: string;
  link_url: string;
}

export interface WhyVirsaPillar {
  index: string;
  punjabi: string;
  title: string;
  text: string;
}

export interface SiteSettings {
  brand_name: string;
  brand_name_punjabi: string;
  tagline: string;
  logo_url: string;
  currency: string;
  currency_symbol: string;
  support_email: string;
  whatsapp_number: string;
  instagram_url: string;
  business_address: string;
  show_business_address: boolean;
  gst_number: string;
  show_gst_details: boolean;
  announcements: string[];
  free_shipping_threshold_inr: number | null;
  standard_shipping_inr: number;
  express_shipping_inr: number;
  delivery_estimate_standard: string;
  delivery_estimate_express: string;
  cod_enabled: boolean;
  cod_fee_inr: number;
  upi_enabled: boolean;
  upi_vpa: string;
  upi_payee_name: string;
  return_window_days: number;
  exchange_conditions: string;
  tax_included_in_price: boolean;
  nav: {
    shop_label: string;
    collections_label: string;
    story_label: string;
    track_label: string;
    size_guide_label: string;
    contact_label: string;
    shop_dropdown_title: string;
  };
  hero: {
    image_url: string;
    origin_label: string;
    heading: string;
    subtitle: string;
    description: string;
    primary_cta_label: string;
    primary_cta_href: string;
    secondary_cta_label: string;
    secondary_cta_href: string;
    folio_caption: string;
    folio_punjabi: string;
    highlights: { title: string; subtitle: string }[];
  };
  heritage: {
    image_url: string;
    eyebrow: string;
    heading: string;
    lead: string;
    body_paragraphs: string[];
    closing_line: string;
    cta_label: string;
    cta_href: string;
    caption_left: string;
    caption_punjabi: string;
  };
  cultural_banner: {
    image_url: string;
    eyebrow: string;
    heading: string;
    subtitle: string;
    cta_label: string;
    cta_href: string;
  };
  homepage_sections: {
    categories: {
      eyebrow: string;
      heading: string;
      description: string;
      featured_badge: string;
      cta_label: string;
      trailing_eyebrow: string;
    };
    bestsellers: {
      eyebrow: string;
      heading: string;
      subtitle: string;
      cta_label: string;
    };
    occasions: {
      eyebrow: string;
      heading: string;
      description: string;
      cta_label: string;
    };
    new_arrivals: {
      eyebrow: string;
      heading: string;
      cta_label: string;
    };
    why_virsa: {
      eyebrow: string;
      heading: string;
      punjabi_subtitle: string;
      description: string;
      pillars: WhyVirsaPillar[];
    };
    instagram: {
      eyebrow: string;
      heading: string;
      subtitle: string;
      cta_label: string;
    };
    reviews: {
      eyebrow: string;
      heading: string;
      note: string;
      empty_eyebrow: string;
      empty_heading: string;
      empty_body: string;
      empty_cta_label: string;
    };
    recently_viewed: {
      eyebrow: string;
      heading: string;
      cta_label: string;
    };
    newsletter: {
      eyebrow: string;
      heading: string;
      description: string;
      email_placeholder: string;
      button_label: string;
      consent_text: string;
    };
  };
  footer: {
    description: string;
    instagram_handle: string;
    shop_heading: string;
    care_heading: string;
    about_heading: string;
    payment_badges: string[];
    rights_text: string;
  };
  website_pages: {
    shop: { title: string; subtitle: string };
    bestsellers: { title: string; subtitle: string };
    new_arrivals: { title: string; subtitle: string };
    our_story: {
      punjabi_paragraph: string;
      pillars: { eyebrow: string; title: string; text: string }[];
      cta_label: string;
    };
    contact: {
      eyebrow: string;
      heading: string;
      subtitle: string;
    };
    track_order: {
      eyebrow: string;
      heading: string;
      subtitle: string;
      help_text: string;
    };
    faqs: {
      eyebrow: string;
      heading: string;
      subtitle: string;
      help_prompt: string;
      help_cta: string;
    };
    size_guide: {
      eyebrow: string;
      heading: string;
      subtitle: string;
      measure_heading: string;
      measure_steps: string[];
      fit_heading: string;
      fit_bullets: string[];
      whatsapp_cta: string;
    };
  };
  shop_dropdown_links: { label: string; href: string }[];
  instagram_posts: InstagramPost[];
  faqs: FAQItem[];
  policies: {
    shipping: string;
    returns: string;
    refund: string;
    cancellation: string;
    privacy: string;
    terms: string;
  };
  size_chart: {
    in_size: string;
    uk_size: string;
    eu_size: string;
    foot_length_cm: string;
  }[];
  size_chart_verified: boolean;
}
