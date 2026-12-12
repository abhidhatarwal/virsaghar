import { getDb } from "./db";
import type { SiteSettings } from "./types";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brand_name: "VIRSA GHAR",
  brand_name_punjabi: "ਵਿਰਸਾ ਘਰ",
  tagline: "A Legacy in Every Step.",
  logo_url: "/images/virsa-ghar-logo.png",
  currency: "INR",
  currency_symbol: "₹",
  support_email: "care@virsaghar.in",
  whatsapp_number: "+919800000000",
  instagram_url: "https://www.instagram.com/virsaghar",
  business_address: "Bareta Village, Mansa District, Punjab, India (Full dispatch address configurable in Admin)",
  show_business_address: false,
  gst_number: "",
  show_gst_details: false,
  announcements: [
    "Discover the Art of Punjabi Juttis.",
    "A Legacy in Every Step.",
    "Crafted with Heritage. Styled for Today.",
  ],
  free_shipping_threshold_inr: null,
  standard_shipping_inr: 120,
  express_shipping_inr: 250,
  delivery_estimate_standard: "5–7 business days across India",
  delivery_estimate_express: "2–4 business days (select pin codes)",
  cod_enabled: true,
  cod_fee_inr: 60,
  return_window_days: 7,
  exchange_conditions:
    "Unworn pairs in original packaging with intact tags may be requested for size exchange within the configured exchange window.",
  tax_included_in_price: true,
  hero: {
    image_url: "/images/demo/hero-editorial.jpg",
    heading: "THE ART OF PUNJABI HERITAGE",
    subtitle: "Where tradition finds its timeless expression.",
    description:
      "Discover heritage-inspired Punjabi juttis that celebrate the beauty of our roots.",
    primary_cta_label: "SHOP COLLECTION",
    primary_cta_href: "/shop",
    secondary_cta_label: "DISCOVER OUR STORY",
    secondary_cta_href: "/our-story",
  },
  heritage: {
    image_url: "/images/demo/heritage-craft.jpg",
    heading: "ROOTED IN BARETA. INSPIRED BY PUNJAB.",
    lead: "Some traditions are too beautiful to fade.",
    body_paragraphs: [
      "From the renowned jutti-making heritage of Bareta village in Mansa, Punjab, VIRSA GHAR draws inspiration from generations of artistry, intricate details and timeless Punjabi culture.",
      "We believe that every jutti carries a story, and every step should reflect the beauty of our roots.",
    ],
    closing_line: "VIRSA GHAR — A Legacy in Every Step.",
    cta_label: "EXPLORE OUR STORY",
    cta_href: "/our-story",
  },
  cultural_banner: {
    image_url: "/images/demo/cultural-banner.jpg",
    heading: "NOT JUST FOOTWEAR. A PIECE OF OUR VIRSA.",
    subtitle: "Tradition lives in the details.",
    cta_label: "EXPLORE THE COLLECTION",
    cta_href: "/collections/heritage",
  },
  shop_dropdown_links: [
    { label: "All Juttis", href: "/shop" },
    { label: "Phulkari Juttis", href: "/collections/phulkari-juttis" },
    { label: "Embroidered Juttis", href: "/collections/embroidered-juttis" },
    { label: "Traditional Juttis", href: "/collections/traditional-juttis" },
    { label: "Designer Juttis", href: "/collections/designer-juttis" },
    { label: "Festive Collection", href: "/collections/festive" },
    { label: "Wedding Collection", href: "/collections/wedding" },
    { label: "Everyday Collection", href: "/collections/everyday" },
    { label: "New Arrivals", href: "/new-arrivals" },
    { label: "Bestsellers", href: "/bestsellers" },
  ],
  instagram_posts: [
    {
      id: "ig-1",
      image_url: "/images/demo/hero-editorial.jpg",
      caption: "Warm sandstone afternoons and traditional Punjabi jutti silhouettes.",
      link_url: "https://www.instagram.com/virsaghar",
    },
    {
      id: "ig-2",
      image_url: "/images/demo/cat-phulkari.jpg",
      caption: "Phulkari threads inspired by Punjab's enduring textile artistry.",
      link_url: "https://www.instagram.com/virsaghar",
    },
    {
      id: "ig-3",
      image_url: "/images/demo/prod-crimson-bridal.jpg",
      caption: "Bridal crimson & antique gold accents for wedding celebrations.",
      link_url: "https://www.instagram.com/virsaghar",
    },
    {
      id: "ig-4",
      image_url: "/images/demo/heritage-craft.jpg",
      caption: "Threads, tools and stories rooted in Bareta, Mansa.",
      link_url: "https://www.instagram.com/virsaghar",
    },
    {
      id: "ig-5",
      image_url: "/images/demo/prod-ivory-pearl.jpg",
      caption: "Soft ivory tones styled for intimate daytime festivities.",
      link_url: "https://www.instagram.com/virsaghar",
    },
    {
      id: "ig-6",
      image_url: "/images/demo/cultural-banner.jpg",
      caption: "Carry a little Punjab wherever you go. #VirsaGhar",
      link_url: "https://www.instagram.com/virsaghar",
    },
  ],
  faqs: [
    {
      id: "faq-1",
      category: "Sizing",
      question: "How do I choose the correct jutti size?",
      answer:
        "Measure your longer foot from heel to the tip of your longest toe in centimetres while standing on a sheet of paper, then compare against our verified Size Guide chart. If you are between sizes or prefer extra room around embroidered uppers, contact our sizing support via WhatsApp before ordering.",
    },
    {
      id: "faq-2",
      category: "Sizing",
      question: "Are all sizes available?",
      answer:
        "Each product page shows live stock for Indian footwear sizes 3 through 10. If your preferred size is temporarily out of stock, you can request a Back-in-Stock notification directly on the product page.",
    },
    {
      id: "faq-3",
      category: "Orders",
      question: "How can I track my order?",
      answer:
        "Visit the Track Your Order page and enter your Order ID along with your registered email address or mobile number to view real-time status updates and courier tracking details once dispatched.",
    },
    {
      id: "faq-4",
      category: "Shipping",
      question: "How long does delivery take?",
      answer:
        "Estimated delivery timelines depend on the selected shipping method and destination pin code. Standard and Express options with live rates are displayed at checkout.",
    },
    {
      id: "faq-5",
      category: "Payments",
      question: "Do you offer Cash on Delivery?",
      answer:
        "Cash on Delivery availability is configurable at checkout based on store settings and serviceable pin codes. Prepaid orders via UPI, cards, and net banking are supported through Razorpay once configured.",
    },
    {
      id: "faq-6",
      category: "Returns & Exchanges",
      question: "Can I exchange my jutti?",
      answer:
        "Size exchanges are handled according to our active Return & Exchange Policy, provided the pair is unworn, clean on the sole, and returned in original packaging.",
    },
    {
      id: "faq-7",
      category: "Returns & Exchanges",
      question: "What is your return policy?",
      answer:
        "Please refer to our Return & Exchange Policy and Refund Policy pages for complete eligibility terms, inspection guidelines, and timelines configured by the store.",
    },
    {
      id: "faq-8",
      category: "Care",
      question: "How do I care for my juttis?",
      answer:
        "Keep embroidered juttis away from excess moisture and direct heat. Gently brush dust away with a soft dry cloth and store each pair in its breathable dust bag in a cool, dry place.",
    },
    {
      id: "faq-9",
      category: "Support",
      question: "How can I contact customer support?",
      answer:
        "You can reach us through the Contact Us page, email our support address, or message us directly via the WhatsApp assistance button.",
    },
  ],
  policies: {
    shipping:
      "## Shipping Policy (Editable in Admin)\n\nOrders are processed from our dispatch facility in India once payment or Cash on Delivery confirmation is completed. Standard and Express shipping rates and estimated delivery windows are displayed clearly at checkout.\n\nOnce shipped, a tracking number and courier link are shared via your order confirmation email and the Track Your Order page. Please ensure your shipping address and PIN code are accurate before placing an order.",
    returns:
      "## Return & Exchange Policy (Editable in Admin)\n\nWe want every pair of VIRSA GHAR juttis to fit comfortably. Eligibility for size exchanges or returns applies strictly to unworn pairs with clean soles, original tags, and intact packaging within the configured return window.\n\nTo request an exchange or return, reach out via our Contact Us page or Track Order section with your Order ID. Store administrators can customize exact return windows, non-returnable clearance exclusions, and pickup fees from the Admin Dashboard.",
    refund:
      "## Refund Policy (Editable in Admin)\n\nApproved refunds are processed back to the original payment method (or bank/UPI details for Cash on Delivery orders, if applicable) after the returned pair passes quality inspection. Standard bank settlement times apply once initiated.",
    cancellation:
      "## Cancellation Policy (Editable in Admin)\n\nOrders may be cancelled before they enter the Packed or Shipped stage. Once dispatched, cancellations are handled under our Return & Exchange Policy. Contact customer support promptly with your Order ID for cancellation assistance.",
    privacy:
      "## Privacy Policy (Editable in Admin)\n\nVIRSA GHAR collects only the customer information necessary to process orders, provide order tracking, respond to enquiries, and send marketing communications when explicit consent has been granted.\n\nWe never store raw payment card details on our servers. All online payments are processed via secure payment gateway integrations. Optional analytics pixels load only in accordance with cookie consent preferences.",
    terms:
      "## Terms & Conditions (Editable in Admin)\n\nBy accessing and shopping on VIRSA GHAR, you agree to provide accurate contact and shipping information and abide by the store's pricing, shipping, and return policies. All product imagery, editorial copy, and brand assets belong to VIRSA GHAR.\n\nUpdate this section in the Admin Dashboard with verified legal entity details before live commercial launch.",
  },
  size_chart: [
    { in_size: "3", uk_size: "3", eu_size: "36", foot_length_cm: "Verify with brand chart" },
    { in_size: "4", uk_size: "4", eu_size: "37", foot_length_cm: "Verify with brand chart" },
    { in_size: "5", uk_size: "5", eu_size: "38", foot_length_cm: "Verify with brand chart" },
    { in_size: "6", uk_size: "6", eu_size: "39", foot_length_cm: "Verify with brand chart" },
    { in_size: "7", uk_size: "7", eu_size: "40", foot_length_cm: "Verify with brand chart" },
    { in_size: "8", uk_size: "8", eu_size: "41", foot_length_cm: "Verify with brand chart" },
    { in_size: "9", uk_size: "9", eu_size: "42", foot_length_cm: "Verify with brand chart" },
    { in_size: "10", uk_size: "10", eu_size: "43", foot_length_cm: "Verify with brand chart" },
  ],
  size_chart_verified: false,
};

export async function getSiteSettings(): Promise<SiteSettings> {
  const db = await getDb();
  const row = await db.queryOne<{ value_json: unknown }>(
    "SELECT value_json FROM site_settings WHERE key = 'main'"
  );

  if (!row) {
    return DEFAULT_SITE_SETTINGS;
  }

  try {
    const parsed = (
      typeof row.value_json === "string"
        ? JSON.parse(row.value_json)
        : row.value_json
    ) as Partial<SiteSettings>;
    const resolvedLogo =
      !parsed.logo_url || parsed.logo_url === "/images/virsa-ghar-logo.jpg"
        ? DEFAULT_SITE_SETTINGS.logo_url
        : parsed.logo_url;
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...parsed,
      logo_url: resolvedLogo,
      hero: { ...DEFAULT_SITE_SETTINGS.hero, ...(parsed.hero || {}) },
      heritage: { ...DEFAULT_SITE_SETTINGS.heritage, ...(parsed.heritage || {}) },
      cultural_banner: {
        ...DEFAULT_SITE_SETTINGS.cultural_banner,
        ...(parsed.cultural_banner || {}),
      },
      policies: { ...DEFAULT_SITE_SETTINGS.policies, ...(parsed.policies || {}) },
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function updateSiteSettings(
  partial: Partial<SiteSettings>
): Promise<SiteSettings> {
  const current = await getSiteSettings();
  const next: SiteSettings = {
    ...current,
    ...partial,
    hero: { ...current.hero, ...(partial.hero || {}) },
    heritage: { ...current.heritage, ...(partial.heritage || {}) },
    cultural_banner: {
      ...current.cultural_banner,
      ...(partial.cultural_banner || {}),
    },
    policies: { ...current.policies, ...(partial.policies || {}) },
  };
  const db = await getDb();
  await db.execute(
    `INSERT INTO site_settings (key, value_json, updated_at)
     VALUES ('main', ?, CURRENT_TIMESTAMP)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = CURRENT_TIMESTAMP`,
    [JSON.stringify(next)]
  );
  return next;
}
