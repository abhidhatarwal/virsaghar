import { getDb } from "./db";
import type { SiteSettings } from "./types";

export const PRODUCTION_POLICIES: SiteSettings["policies"] = {
  shipping: `## Dispatch & Processing

Every VIRSA GHAR order is carefully inspected, packed in our signature protective box and cotton dust bag, and dispatched within 1–2 business days (excluding Sundays and public holidays). During peak festive or bridal seasons, dispatch may take up to 3 business days.

## Delivery Options Across India

- Standard Pan-India Delivery: Typically delivered within 5–7 business days from dispatch at ₹120 per order (or complimentary when an order meets an active free-shipping offer shown at checkout).
- Express Priority Delivery: Typically delivered within 2–4 business days across serviceable metro and tier-1/tier-2 PIN codes at ₹250 per order.
- Cash on Delivery (COD): Available on eligible Indian PIN codes with a ₹60 handling fee displayed transparently at checkout.

## Order Tracking & Notifications

Once your parcel leaves our dispatch facility, you will receive an Order ID and courier tracking reference via email. You can check live dispatch milestones anytime on our Track Your Order page.

## Address Accuracy & Delivery Attempts

Please verify your house/flat number, street address, city, state, and 6-digit PIN code before confirming your order. Our courier partners attempt delivery up to three times before returning an undelivered parcel to origin.

## Damaged or Tampered Parcels

If the outer parcel appears torn, crushed, or tampered with upon arrival, please record a short unboxing video and photograph the package label, then write to care@virsaghar.shop within 48 hours of delivery so we can resolve it promptly.`,

  returns: `## 7-Day Size Exchange & Return Window

We want every pair of VIRSA GHAR juttis to feel effortless from the very first step. If your pair does not fit as expected or arrives with a manufacturing defect, you may request a size exchange or return within 7 days of the delivery date.

## Condition Requirements

- Pairs must be completely unworn, tried only indoors on a clean carpeted or soft surface.
- Soles, uppers, embroidery threads, pearls, and inner lining must be clean and free of creases, scuffs, perfume, or moisture marks.
- Original packaging — including the shoe box, protective tissue, cotton dust pouch, and intact tags — must be returned together.

## How to Request a Size Exchange or Return

- Contact our Customer Care team via the Contact Us page, email care@virsaghar.shop, or message us on WhatsApp with your Order ID, registered email/phone, and preferred replacement size.
- Once approved, our team will arrange a reverse pickup from your delivery address (subject to courier pickup serviceability; otherwise self-ship instructions will be shared).
- Replacement pairs are dispatched promptly after the returned pair passes quality inspection.

## Non-Returnable Exceptions

- Customized orders tailored specifically to a customer's foot measurements or bespoke colour requests are final sale unless received damaged or incorrect.
- Items showing outdoor wear, soiled soles, missing packaging, or signs of misuse will not qualify for exchange or refund.`,

  refund: `## Quality Inspection

All returned parcels undergo a routine quality check within 2–3 business days of reaching our facility to confirm the footwear is unworn and accompanied by original packaging.

## Refund Timelines by Payment Method

- Prepaid Orders (UPI, Credit/Debit Cards, Net Banking, Wallets): Approved refunds are credited directly back to your original payment method within 5–7 business days after inspection approval.
- Cash on Delivery (COD) Orders: Approved refunds are transferred via IMPS/NEFT bank transfer or UPI after you confirm your verified account details with our support team (typically settled within 5–7 business days).

## Deductions & Shipping Charges

- Shipping charges and Cash on Delivery (COD) fees are non-refundable once an order has been dispatched, except where the item delivered was defective, damaged in transit, or incorrect.
- Where a partial order is returned, discounts or promotional coupon proportions are adjusted according to the retained order value.

## Delayed Refunds

If more than 7 business days have passed since your refund confirmation email, please check with your bank or UPI provider first and then contact care@virsaghar.shop with your Order ID and refund reference number.`,

  cancellation: `## Cancelling Before Dispatch

Orders may be cancelled prior to entering the Packed or Shipped stage. To request an immediate cancellation, please contact Customer Care via our Contact Us page, email care@virsaghar.shop, or reach us on WhatsApp with your Order ID as soon as possible.

## Orders Already Packed or Shipped

Once an order has been packed for courier handover or dispatched, cancellation is no longer possible in transit. In that case, you may decline delivery or proceed through our 7-day Return & Exchange Policy once the parcel arrives.

## Prepaid Cancellation Refunds

Verified cancellations of prepaid orders before dispatch are refunded in full to the original payment source within 5–7 business days.

## Cancellations Initiated by VIRSA GHAR

In rare cases where a requested size fails final quality inspection before dispatch, an address PIN code is unserviceable by courier partners, or a pricing/technical discrepancy occurs, VIRSA GHAR reserves the right to cancel the order and issue a full refund immediately.`,

  privacy: `## Information We Collect

When you browse VIRSA GHAR, create an account, subscribe to our dispatch letters, or place an order, we collect only the information required to serve your purchase and support experience:

- Contact Details: Full name, email address, and mobile number.
- Delivery & Billing Information: House/flat number, street locality, landmark, city, state, PIN code, and billing address if different.
- Order & Care History: Purchased styles, selected sizes, order milestones, and customer support correspondence.

## How We Use Your Information

- Processing, fulfilling, shipping, and tracking your footwear orders across India.
- Sending order confirmations, shipping updates, return notifications, and account verification messages.
- Responding to sizing guidance questions and customer care enquiries.
- Sharing collection launches and brand stories only when you have explicitly opted into newsletter communications.

## Payment Data & Security

VIRSA GHAR never collects, processes, or stores raw debit/credit card numbers, CVV codes, or net banking credentials on its servers. Online payments are handled securely through PCI-DSS compliant payment gateway partners using encrypted checkout sessions.

## Sharing & Third-Party Partners

We share only the minimum required delivery information with trusted courier partners (for order dispatch and tracking) and authorized communication or payment infrastructure providers strictly to complete your transaction. We never sell or rent personal customer information to third-party marketers.

## Cookies & Your Privacy Rights

Essential browser storage is used strictly to preserve your shopping bag, wishlist, and signed-in session. You may request access to, correction of, or deletion of your personal profile information anytime by emailing care@virsaghar.shop.`,

  terms: `## Welcome to VIRSA GHAR

By accessing, browsing, or purchasing from virsaghar.shop ("VIRSA GHAR", "we", "us", or "our"), you agree to follow these Terms & Conditions along with our Shipping, Return & Exchange, Refund, Cancellation, and Privacy policies.

## Eligibility & Account Responsibility

You confirm that you are at least 18 years of age (or shopping with parental/guardian supervision) and that all contact, billing, and delivery information submitted during checkout or registration is complete and accurate.

## Product Craftsmanship & Representation

- Punjabi juttis celebrate detailed embroidery, threadwork, velvet, silk finishes, and delicate embellishments. Subtle variations between pairs are part of traditional craft character.
- Product photographs are captured under natural daylight to represent true tones; slight differences may still occur depending on individual screen calibration.
- Sizing follows Indian footwear standards (Sizes 3–10); please consult our Size Guide before ordering.

## Pricing, Taxes & Availability

All listed prices are in Indian Rupees (INR ₹) and are inclusive of applicable taxes unless stated otherwise at checkout. Inventory availability is updated dynamically; adding a pair to your shopping bag does not reserve stock until an order is confirmed.

## Intellectual Property

All trademarks, wordmarks (VIRSA GHAR / ਵਿਰਸਾ ਘਰ), emblems, original photography, copy, and visual layouts on this website are the intellectual property of VIRSA GHAR and may not be reproduced, redistributed, or used commercially without prior written consent.

## Limitation of Liability

To the maximum extent permitted by applicable Indian law, VIRSA GHAR shall not be liable for indirect, incidental, or consequential delays caused by courier disruptions, natural events, or inaccurate shipping details supplied at checkout. Liability for any verified order claim shall not exceed the purchase amount paid for that order.

## Governing Law & Jurisdiction

These Terms & Conditions are governed by and construed in accordance with the laws of India. Any disputes arising in connection with purchases or website use shall be subject to the exclusive jurisdiction of competent courts in Mansa, Punjab, India.`,
};

export const PRODUCTION_FAQS: SiteSettings["faqs"] = [
  {
    id: "faq-1",
    category: "Sizing",
    question: "How do I choose the correct jutti size?",
    answer:
      "Measure your longer foot from heel to the tip of your longest toe in centimetres while standing flat on a sheet of paper against a wall, then compare against our Size Guide chart. If you fall between sizes or have a wide forefoot, message us on WhatsApp for quick sizing guidance before ordering.",
  },
  {
    id: "faq-2",
    category: "Sizing",
    question: "Are all sizes available?",
    answer:
      "Every product page displays real-time stock across Indian footwear sizes 3 to 10. If your preferred size is temporarily out of stock, enter your email under Back-in-Stock Alerts on that page to receive an instant notification when it returns.",
  },
  {
    id: "faq-3",
    category: "Orders",
    question: "How can I track my order?",
    answer:
      "Visit our Track Your Order page and enter your Order ID alongside your registered email address or mobile number to view live order status and courier tracking details.",
  },
  {
    id: "faq-4",
    category: "Shipping",
    question: "How long does delivery take?",
    answer:
      "Orders dispatch within 1–2 business days. Standard Pan-India delivery typically reaches you in 5–7 business days, while Express delivery arrives within 2–4 business days across serviceable PIN codes.",
  },
  {
    id: "faq-5",
    category: "Payments",
    question: "Do you offer Cash on Delivery?",
    answer:
      "Yes, Cash on Delivery (COD) is available on eligible PIN codes across India at checkout alongside online payment options as active.",
  },
  {
    id: "faq-6",
    category: "Returns & Exchanges",
    question: "Can I exchange my jutti?",
    answer:
      "Yes. Unworn pairs with spotless soles, intact tags, and original packaging can be exchanged for a different size within 7 days of delivery.",
  },
  {
    id: "faq-7",
    category: "Returns & Exchanges",
    question: "What is your return policy?",
    answer:
      "Returns for unworn pairs in original packaging are accepted within 7 days of delivery. Please see our Return & Exchange Policy and Refund Policy pages for complete inspection guidelines and settlement timelines.",
  },
  {
    id: "faq-8",
    category: "Care",
    question: "How do I care for my juttis?",
    answer:
      "Keep embroidered, tilla, pearl, and velvet juttis away from excess moisture and direct heat. Gently dust after wearing with a soft dry cloth and store each pair inside its breathable cotton pouch away from heavy items.",
  },
  {
    id: "faq-9",
    category: "Support",
    question: "How can I contact customer support?",
    answer:
      "Write to us anytime through the Contact Us page, email care@virsaghar.shop, or chat with us directly via the WhatsApp assistance button.",
  },
];

export const PRODUCTION_SIZE_CHART: SiteSettings["size_chart"] = [
  { in_size: "3", uk_size: "3", eu_size: "36", foot_length_cm: "22.0 cm" },
  { in_size: "4", uk_size: "4", eu_size: "37", foot_length_cm: "22.8 cm" },
  { in_size: "5", uk_size: "5", eu_size: "38", foot_length_cm: "23.5 cm" },
  { in_size: "6", uk_size: "6", eu_size: "39", foot_length_cm: "24.2 cm" },
  { in_size: "7", uk_size: "7", eu_size: "40", foot_length_cm: "25.0 cm" },
  { in_size: "8", uk_size: "8", eu_size: "41", foot_length_cm: "25.8 cm" },
  { in_size: "9", uk_size: "9", eu_size: "42", foot_length_cm: "26.5 cm" },
  { in_size: "10", uk_size: "10", eu_size: "43", foot_length_cm: "27.2 cm" },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brand_name: "VIRSA GHAR",
  brand_name_punjabi: "ਵਿਰਸਾ ਘਰ",
  tagline: "A Legacy in Every Step.",
  logo_url: "/images/virsa-ghar-logo.png",
  currency: "INR",
  currency_symbol: "₹",
  support_email: "care@virsaghar.shop",
  whatsapp_number: "+919800000000",
  instagram_url: "https://www.instagram.com/virsaghar",
  business_address: "Bareta Village, Mansa District, Punjab 151501, India",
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
    "Unworn pairs in original packaging with intact tags may be requested for size exchange or return within 7 days of delivery.",
  tax_included_in_price: true,
  nav: {
    shop_label: "Shop",
    collections_label: "Collections",
    story_label: "Our Story",
    track_label: "Track Your Order",
    size_guide_label: "Size Guide",
    contact_label: "Contact Us",
    shop_dropdown_title: "Categories & Edits",
  },
  hero: {
    image_url: "/images/demo/hero-editorial.jpg",
    origin_label: "Bareta · Mansa · Punjab",
    heading: "THE ART OF PUNJABI HERITAGE",
    subtitle: "Where tradition finds its timeless expression.",
    description:
      "Discover heritage-inspired Punjabi juttis that celebrate the beauty of our roots.",
    primary_cta_label: "SHOP COLLECTION",
    primary_cta_href: "/shop",
    secondary_cta_label: "DISCOVER OUR STORY",
    secondary_cta_href: "/our-story",
    folio_caption: "Folio 01 — The Heritage Edit",
    folio_punjabi: "ਪੰਜਾਬੀ ਵਿਰਸਾ",
    highlights: [
      { title: "Sizes 3–10", subtitle: "Indian Fit" },
      { title: "Pan-India", subtitle: "Insured Dispatch" },
      { title: "A Legacy", subtitle: "In Every Step" },
    ],
  },
  heritage: {
    image_url: "/images/demo/heritage-craft.jpg",
    eyebrow: "03 / Heritage Monograph",
    heading: "ROOTED IN BARETA. INSPIRED BY PUNJAB.",
    lead: "Some traditions are too beautiful to fade.",
    body_paragraphs: [
      "From the renowned jutti-making heritage of Bareta village in Mansa, Punjab, VIRSA GHAR draws inspiration from generations of artistry, intricate details and timeless Punjabi culture.",
      "We believe that every jutti carries a story, and every step should reflect the beauty of our roots.",
    ],
    closing_line: "VIRSA GHAR — A Legacy in Every Step.",
    cta_label: "EXPLORE OUR STORY",
    cta_href: "/our-story",
    caption_left: "Bareta · Mansa District",
    caption_punjabi: "ਬਰੇਟਾ, ਪੰਜਾਬ",
  },
  cultural_banner: {
    image_url: "/images/demo/cultural-banner.jpg",
    eyebrow: "ਵਿਰਸਾ · Riwayat & Rang",
    heading: "NOT JUST FOOTWEAR. A PIECE OF OUR VIRSA.",
    subtitle: "Tradition lives in the details.",
    cta_label: "EXPLORE THE COLLECTION",
    cta_href: "/collections/heritage",
  },
  homepage_sections: {
    categories: {
      eyebrow: "01 / Curated Silhouettes",
      heading: "Find Your Perfect Pair",
      description:
        "A collection for every mood, moment and celebration — from phulkari threadwork to serene daily staples.",
      featured_badge: "Featured Craft",
      cta_label: "Shop Now →",
      trailing_eyebrow: "Index 06 · Daily Rotation",
    },
    bestsellers: {
      eyebrow: "02 / Signature Pairs",
      heading: "The Loved Collection",
      subtitle: "Our most-loved expressions of Punjabi craftsmanship.",
      cta_label: "View All Bestsellers →",
    },
    occasions: {
      eyebrow: "04 / Dressed for the Moment",
      heading: "Made for Every Celebration",
      description:
        "Selected edits for pheras, sangeet evenings, festive warmth, and daily poise.",
      cta_label: "Explore →",
    },
    new_arrivals: {
      eyebrow: "05 / Latest Releases",
      heading: "Fresh from Our Collection",
      cta_label: "View All New Arrivals →",
    },
    why_virsa: {
      eyebrow: "06 / The Virsa House",
      heading: "Why VIRSA GHAR?",
      punjabi_subtitle: "ਸਾਡੀ ਪਹਿਚਾਣ — ਰਵਾਇਤ ਅਤੇ ਸਲੀਕਾ",
      description:
        "Every pair is presented with cultural honesty, quiet comfort, and reverence for Punjabi heritage.",
      pillars: [
        {
          index: "01",
          punjabi: "ਪੰਜਾਬੀ ਵਿਰਸਾ",
          title: "Inspired by Punjabi Heritage",
          text: "Rooted in the rich cultural traditions of Punjab, honouring motifs and silhouettes remembered across generations.",
        },
        {
          index: "02",
          punjabi: "ਬਾਰੀਕ ਹੁਨਰ",
          title: "Beautiful Craftsmanship",
          text: "Celebrating the intricate needlework, threadwork, and quiet architectural balance of classic Punjabi juttis.",
        },
        {
          index: "03",
          punjabi: "ਹਰ ਜਸ਼ਨ ਲਈ",
          title: "Made for Every Occasion",
          text: "Curated thoughtfully for bridal pheras, festive gatherings, and understated everyday wear.",
        },
        {
          index: "04",
          punjabi: "ਸਦਾਬਹਾਰ ਅੰਦਾਜ਼",
          title: "A Touch of Tradition",
          text: "Bringing timeless Punjabi aesthetics effortlessly into contemporary Indian wardrobes.",
        },
      ],
    },
    instagram: {
      eyebrow: "07 / Visual Journal · @virsaghar",
      heading: "A LITTLE MORE VIRSA",
      subtitle:
        "Follow our journey, discover new collections and get inspired by Punjabi style.",
      cta_label: "Follow Us on Instagram",
    },
    reviews: {
      eyebrow: "08 / Patron Ledger",
      heading: "Loved by Our Customers",
      note: "Genuine fit impressions and styling notes shared by VIRSA GHAR customers.",
      empty_eyebrow: "Patron Stories",
      empty_heading: "Share Your Pair",
      empty_body:
        "Stepped out in a VIRSA GHAR pair? Leave your fit notes and photographs on any product page or directly from your customer account after delivery.",
      empty_cta_label: "Explore Collection",
    },
    recently_viewed: {
      eyebrow: "Your Viewing Archive",
      heading: "Recently Viewed Pairs",
      cta_label: "View All Juttis →",
    },
    newsletter: {
      eyebrow: "The Virsa Dispatch",
      heading: "Stay Connected to Our Virsa",
      description:
        "Be the first to discover new collections, special launches and stories inspired by Punjab.",
      email_placeholder: "Your email address",
      button_label: "Subscribe",
      consent_text:
        "I agree to receive collection updates and brand stories from VIRSA GHAR in accordance with the Privacy Policy.",
    },
  },
  footer: {
    description:
      "Inspired by the traditional Punjabi jutti legacy of Bareta village, Mansa, Punjab. Rooted in culture, styled for modern wardrobes across India.",
    instagram_handle: "@virsaghar",
    shop_heading: "Shop",
    care_heading: "Customer Care",
    about_heading: "About & Contact",
    payment_badges: ["UPI", "Visa", "Mastercard", "RuPay", "NetBanking"],
    rights_text: "All rights reserved.",
  },
  website_pages: {
    shop: {
      title: "All Punjabi Juttis",
      subtitle:
        "Refined silhouettes inspired by Punjabi heritage, culture and timeless embroidery.",
    },
    bestsellers: {
      title: "The Loved Collection — Bestsellers",
      subtitle: "Our most-loved expressions of Punjabi craftsmanship and festive style.",
    },
    new_arrivals: {
      title: "New Arrivals",
      subtitle:
        "Fresh from our collection — ordered automatically by latest publication date.",
    },
    our_story: {
      punjabi_paragraph:
        "At VIRSA GHAR, we celebrate Punjabi words and traditions that carry meaning across generations — Virsa (heritage), Rang (colour), Riwayat (tradition) and Hunar (skill).",
      pillars: [
        {
          eyebrow: "Origin",
          title: "Bareta, Mansa",
          text: "Inspired by Bareta village in Mansa district, Punjab — a town long celebrated for traditional Punjabi jutti artistry.",
        },
        {
          eyebrow: "Philosophy",
          title: "Authentic Restraint",
          text: "Traditional yet contemporary. Refined silhouettes designed to pair effortlessly with both festive ensembles and everyday wardrobes.",
        },
        {
          eyebrow: "Craft",
          title: "Thoughtful Detail",
          text: "Materials, embroidery notes, care instructions, and sizing details are shared clearly on every product page so you can choose with confidence.",
        },
      ],
      cta_label: "Explore All Juttis",
    },
    contact: {
      eyebrow: "Customer Care",
      heading: "Contact VIRSA GHAR",
      subtitle:
        "Questions about sizing, orders, exchanges, or custom requests? Write to us below or connect via WhatsApp.",
    },
    track_order: {
      eyebrow: "Shipment Status",
      heading: "Track Your Order",
      subtitle:
        "Enter your VIRSA GHAR Order ID along with your registered email address or mobile number.",
      help_text: "Need help locating your Order ID? Check your confirmation email or reach out via Customer Care.",
    },
    faqs: {
      eyebrow: "Help Centre",
      heading: "Frequently Asked Questions",
      subtitle:
        "Answers to common questions on sizing, Indian shipping timelines, payments, exchanges, and jutti care.",
      help_prompt: "Still have a question about a specific pair or order?",
      help_cta: "Contact Customer Care",
    },
    size_guide: {
      eyebrow: "Fit & Measurements",
      heading: "Punjabi Jutti Size Guide",
      subtitle:
        "Follow our home measurement instructions to choose a comfortable fit across Indian sizes 3 to 10.",
      measure_heading: "Measuring Your Foot at Home",
      measure_steps: [
        "Place an A4 sheet of paper flat against a wall on a hard floor.",
        "Stand barefoot with your heel gently resting against the wall.",
        "Mark the tip of your longest toe on the paper with a pen held upright.",
        "Measure from the wall edge to the mark in centimetres for both feet.",
        "Always use the longer foot measurement when selecting your size.",
      ],
      fit_heading: "Fit Guidance",
      fit_bullets: [
        "Traditional Punjabi juttis have a symmetric profile that moulds naturally to your left and right foot shape over initial wears.",
        "If you have a wide forefoot or high instep, reach out to our team before ordering heavily embroidered bridal styles.",
      ],
      whatsapp_cta: "Ask for Size Assistance on WhatsApp",
    },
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
  faqs: PRODUCTION_FAQS,
  policies: PRODUCTION_POLICIES,
  size_chart: PRODUCTION_SIZE_CHART,
  size_chart_verified: true,
};

export function mergeSiteSettings(
  base: SiteSettings,
  patch: Partial<SiteSettings>
): SiteSettings {
  const hs = patch.homepage_sections;
  const wp = patch.website_pages;
  const bhs = base.homepage_sections;
  const bwp = base.website_pages;
  const resolvedLogo =
    !patch.logo_url || patch.logo_url === "/images/virsa-ghar-logo.jpg"
      ? base.logo_url
      : patch.logo_url;

  return {
    ...base,
    ...patch,
    logo_url: resolvedLogo,
    nav: { ...base.nav, ...(patch.nav || {}) },
    hero: {
      ...base.hero,
      ...(patch.hero || {}),
      highlights: patch.hero?.highlights ?? base.hero.highlights,
    },
    heritage: {
      ...base.heritage,
      ...(patch.heritage || {}),
      body_paragraphs:
        patch.heritage?.body_paragraphs ?? base.heritage.body_paragraphs,
    },
    cultural_banner: {
      ...base.cultural_banner,
      ...(patch.cultural_banner || {}),
    },
    homepage_sections: {
      categories: { ...bhs.categories, ...(hs?.categories || {}) },
      bestsellers: { ...bhs.bestsellers, ...(hs?.bestsellers || {}) },
      occasions: { ...bhs.occasions, ...(hs?.occasions || {}) },
      new_arrivals: { ...bhs.new_arrivals, ...(hs?.new_arrivals || {}) },
      why_virsa: {
        ...bhs.why_virsa,
        ...(hs?.why_virsa || {}),
        pillars: hs?.why_virsa?.pillars ?? bhs.why_virsa.pillars,
      },
      instagram: { ...bhs.instagram, ...(hs?.instagram || {}) },
      reviews: { ...bhs.reviews, ...(hs?.reviews || {}) },
      recently_viewed: {
        ...bhs.recently_viewed,
        ...(hs?.recently_viewed || {}),
      },
      newsletter: { ...bhs.newsletter, ...(hs?.newsletter || {}) },
    },
    footer: {
      ...base.footer,
      ...(patch.footer || {}),
      payment_badges:
        patch.footer?.payment_badges ?? base.footer.payment_badges,
    },
    website_pages: {
      shop: { ...bwp.shop, ...(wp?.shop || {}) },
      bestsellers: { ...bwp.bestsellers, ...(wp?.bestsellers || {}) },
      new_arrivals: { ...bwp.new_arrivals, ...(wp?.new_arrivals || {}) },
      our_story: {
        ...bwp.our_story,
        ...(wp?.our_story || {}),
        pillars: wp?.our_story?.pillars ?? bwp.our_story.pillars,
      },
      contact: { ...bwp.contact, ...(wp?.contact || {}) },
      track_order: { ...bwp.track_order, ...(wp?.track_order || {}) },
      faqs: { ...bwp.faqs, ...(wp?.faqs || {}) },
      size_guide: {
        ...bwp.size_guide,
        ...(wp?.size_guide || {}),
        measure_steps:
          wp?.size_guide?.measure_steps ?? bwp.size_guide.measure_steps,
        fit_bullets: wp?.size_guide?.fit_bullets ?? bwp.size_guide.fit_bullets,
      },
    },
    policies: { ...base.policies, ...(patch.policies || {}) },
  };
}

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
    return mergeSiteSettings(DEFAULT_SITE_SETTINGS, parsed);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function updateSiteSettings(
  partial: Partial<SiteSettings>
): Promise<SiteSettings> {
  const current = await getSiteSettings();
  const next = mergeSiteSettings(current, partial);
  const db = await getDb();
  await db.execute(
    `INSERT INTO site_settings (key, value_json, updated_at)
     VALUES ('main', ?, CURRENT_TIMESTAMP)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = CURRENT_TIMESTAMP`,
    [JSON.stringify(next)]
  );
  return next;
}
