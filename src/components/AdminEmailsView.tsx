"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Mail, RefreshCw, Send } from "lucide-react";
import type { DepartmentKey } from "@/lib/types";
import type { AuthUser } from "./StoreProvider";

const cardCls =
  "bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)]";
const inputCls =
  "w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-neutral-200 text-xs text-charcoal placeholder:text-neutral-400 focus:bg-white focus:border-maroon focus:outline-none transition-colors";

interface SentEmailRow {
  id: string;
  sender_name: string;
  sender_email: string;
  recipient_email: string;
  recipient_type: string;
  subject: string;
  body: string;
  status: string;
  detail: string;
  created_at: string;
}

interface SenderOption {
  email: string;
  label: string;
  displayName: string;
  group: string;
}

interface EmailTemplate {
  id: string;
  group:
    | "General"
    | "Executive & Onboarding (CEO / COO)"
    | "Brand & Marketing"
    | "Tech & Support"
    | "Inventory & Dispatch"
    | "Finance & Accounts";
  deptKey?: DepartmentKey;
  execOnly?: boolean;
  label: string;
  subject: string;
  message: string;
  recipientType?: "custom" | "customer" | "team";
  recommendedFrom?: string;
}

const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: "blank",
    group: "General",
    label: "Blank Custom Email",
    subject: "",
    message: "",
  },
  {
    id: "general-enquiry-reply",
    group: "General",
    label: "General Customer Enquiry Reply",
    recipientType: "customer",
    recommendedFrom: "info@virsaghar.shop",
    subject: "Thank You for Reaching Out to VIRSA GHAR",
    message:
      "Sat Sri Akal [Name],\n\nThank you for contacting VIRSA GHAR. We have received your message and are delighted to assist you.\n\n[Add your personalized response here]\n\nFor quick styling or sizing help, feel free to reply directly to this email.\n\nWarm regards,\nVIRSA GHAR Team",
  },

  // --- EXECUTIVE & ONBOARDING (CEO / COO ONLY) ---
  {
    id: "exec-onboard-welcome",
    group: "Executive & Onboarding (CEO / COO)",
    execOnly: true,
    label: "New Team Member Onboarding Welcome",
    recipientType: "team",
    subject: "Welcome to VIRSA GHAR — Your Executive Portal & Onboarding Details",
    message:
      "Sat Sri Akal [Name],\n\nWelcome to the VIRSA GHAR family! We are thrilled to have you join us as [Role / Designation] in the [Department] department.\n\nHere are your onboarding details to get started:\n• Management Portal: https://www.virsaghar.shop/admin\n• Work Email: [work-email@virsaghar.shop]\n• Temporary Password: [Share securely separately]\n• Reporting To: [Manager Name & Title]\n\nFirst-Day Checklist:\n1. Sign in to the Portal and open 'My Profile' to update your password and phone number.\n2. Review the Organisation Chart and introduce yourself in Team Chat.\n3. Check your department Tasks board for your Week 1 priorities.\n\nLooking forward to building a legacy together.\n\nWarm regards,\nVIRSA GHAR Leadership",
  },
  {
    id: "exec-vp-appointment",
    group: "Executive & Onboarding (CEO / COO)",
    execOnly: true,
    label: "Department Head / VP Appointment Letter",
    recipientType: "team",
    subject: "VIRSA GHAR — Leadership Appointment & Department Mandate",
    message:
      "Dear [Name],\n\nWe are pleased to formally confirm your appointment as [VP Title] leading the [Department Name] division at VIRSA GHAR.\n\nYour department email ([dept@virsaghar.shop]) and full departmental portal permissions are now active. Please review your team workflow, pending tasks, and weekly reporting milestones in the Executive Portal.\n\nThank you for taking ownership of this pillar of VIRSA GHAR.\n\nWarm regards,\nCEO & COO · VIRSA GHAR",
  },
  {
    id: "exec-boutique-partnership",
    group: "Executive & Onboarding (CEO / COO)",
    execOnly: true,
    label: "Boutique / Trunk Show Partnership Proposal",
    recipientType: "custom",
    recommendedFrom: "info@virsaghar.shop",
    subject: "Curated Collaboration Proposal — VIRSA GHAR Punjabi Juttis",
    message:
      "Sat Sri Akal [Partner Name],\n\nI am writing from VIRSA GHAR (www.virsaghar.shop), a modern ethnic footwear label inspired by traditional Punjabi jutti craftsmanship from Bareta, Mansa, Punjab.\n\nWe admired [Boutique / Studio Name]'s curation and would love to explore a seasonal trunk show, bridal styling showcase, or curated collection partnership.\n\nLet us know a convenient time this week for a brief introduction call.\n\nWarm regards,\nVIRSA GHAR Leadership",
  },
  {
    id: "exec-artisan-karigar",
    group: "Executive & Onboarding (CEO / COO)",
    execOnly: true,
    label: "Karigar & Craftsmanship Sampling Outreach",
    recipientType: "custom",
    subject: "VIRSA GHAR — Sampling & Embroidery Craftsmanship Inquiry",
    message:
      "Sat Sri Akal [Name],\n\nWe are developing our upcoming heritage collection at VIRSA GHAR and would like to discuss sampling embroidery swatches, Phulkari motifs, and finishing standards with your workshop.\n\nCould you please share sample timelines, minimum pair quantities, and lead times for size runs 3 to 10?\n\nWarm regards,\nVIRSA GHAR Leadership",
  },
  {
    id: "exec-weekly-sync",
    group: "Executive & Onboarding (CEO / COO)",
    execOnly: true,
    label: "Weekly Leadership & Department Sync",
    recipientType: "team",
    subject: "VIRSA GHAR Weekly Sync — Department Updates Requested",
    message:
      "Team,\n\nAhead of our weekly operations review, please update your portal metrics and come prepared with:\n• Brand & Marketing: Active campaign performance, new launches, and subscriber growth\n• Tech & Support: Open customer tickets, review queue, and site analytics highlights\n• Inventory & Dispatch: Pending dispatch orders, courier SLAs, and low-stock sizes\n• Finance & Accounts: Revenue reconciliation, COD settlements, and refund queue\n\nThank you,\nVIRSA GHAR Executive Board",
  },
  {
    id: "exec-vip-resolution",
    group: "Executive & Onboarding (CEO / COO)",
    execOnly: true,
    label: "Executive VIP Care & Escalation Note",
    recipientType: "customer",
    recommendedFrom: "care@virsaghar.shop",
    subject: "A Personal Note from VIRSA GHAR Leadership — Order [ORDER #]",
    message:
      "Sat Sri Akal [Customer Name],\n\nThank you for bringing your concern regarding Order [ORDER #] to our attention. At VIRSA GHAR, every pair and every customer experience matters deeply to us.\n\nWe have personally reviewed this with our team and arranged [replacement dispatch / priority refund / sizing exchange] for you immediately.\n\nPlease reply directly if there is anything further we can do to make this right.\n\nWith gratitude,\nVIRSA GHAR Leadership",
  },

  // --- BRAND & MARKETING ---
  {
    id: "brand-launch",
    group: "Brand & Marketing",
    deptKey: "brand_marketing",
    label: "Festival & Wedding Collection Launch",
    recipientType: "customer",
    recommendedFrom: "brand@virsaghar.shop",
    subject: "Fresh from VIRSA GHAR — Crafted for This Season",
    message:
      "Sat Sri Akal [Name],\n\nOur latest Phulkari, Zari, and Bridal Juttis have just arrived at www.virsaghar.shop.\n\nEach pair celebrates timeless Punjabi aesthetics styled for weddings, sangeet nights, and effortless everyday elegance.\n\nExplore the collection: https://www.virsaghar.shop/new-arrivals\n\nWarm regards,\nBrand & Marketing · VIRSA GHAR",
  },
  {
    id: "brand-creator-collab",
    group: "Brand & Marketing",
    deptKey: "brand_marketing",
    label: "Creator / Stylist Collaboration Invite",
    recipientType: "custom",
    recommendedFrom: "brand@virsaghar.shop",
    subject: "Styling Collaboration with VIRSA GHAR (Punjabi Juttis)",
    message:
      "Sat Sri Akal [Creator Name],\n\nWe love your editorial ethnic aesthetic and would be thrilled to collaborate on a styling feature with VIRSA GHAR!\n\nWe would love to gift a pair from our Phulkari or Wedding collection for your upcoming festive lookbook. Please let us know your preferred style and Indian footwear size (3–10).\n\nWarm regards,\nBrand & Marketing · VIRSA GHAR",
  },
  {
    id: "brand-vip-coupon",
    group: "Brand & Marketing",
    deptKey: "brand_marketing",
    label: "Exclusive Festive Code & VIP Early Access",
    recipientType: "customer",
    recommendedFrom: "brand@virsaghar.shop",
    subject: "An Exclusive Gift for Your Next VIRSA GHAR Pair",
    message:
      "Sat Sri Akal [Name],\n\nAs a valued member of our VIRSA GHAR community, enjoy early access to our newest arrivals with code [COUPON CODE] at checkout.\n\nShop now: https://www.virsaghar.shop/shop\n\nWarm regards,\nVIRSA GHAR",
  },
  {
    id: "brand-review-request",
    group: "Brand & Marketing",
    deptKey: "brand_marketing",
    label: "Post-Delivery Styling & Review Request",
    recipientType: "customer",
    recommendedFrom: "brand@virsaghar.shop",
    subject: "How Are Your New VIRSA GHAR Juttis?",
    message:
      "Sat Sri Akal [Name],\n\nWe hope your VIRSA GHAR pair arrived safely and feels wonderful on your feet!\n\nIf you have a moment, we would love for you to share a quick review on the product page or tag @virsaghar on Instagram.\n\nWith gratitude,\nBrand & Marketing · VIRSA GHAR",
  },

  // --- TECH & SUPPORT ---
  {
    id: "tech-size-guide",
    group: "Tech & Support",
    deptKey: "tech_support",
    label: "Jutti Size Guidance & Measurement Steps",
    recipientType: "customer",
    recommendedFrom: "care@virsaghar.shop",
    subject: "VIRSA GHAR Size Guide — Finding Your Perfect Jutti Fit",
    message:
      "Sat Sri Akal [Name],\n\nHere is a quick guide to picking the right size for your Punjabi juttis:\n1. Stand with your heel lightly against a wall on a blank sheet of paper.\n2. Mark the tip of your longest toe and measure the length in cm.\n3. Compare with our chart at https://www.virsaghar.shop/size-guide.\n\nIf you are between two sizes or have a wider foot profile, we usually recommend sizing up for initial comfort. Reply with your measurement and we will match your exact pair!\n\nWarm regards,\nCustomer Care · VIRSA GHAR",
  },
  {
    id: "tech-exchange-approved",
    group: "Tech & Support",
    deptKey: "tech_support",
    label: "Size Exchange Approval & Pickup Scheduled",
    recipientType: "customer",
    recommendedFrom: "care@virsaghar.shop",
    subject: "Size Exchange Approved — Order [ORDER #]",
    message:
      "Sat Sri Akal [Name],\n\nYour size exchange request for Order [ORDER #] has been approved!\n\nReverse pickup is scheduled within [24–48 hours]. Please keep the unworn juttis in their original box and dust bag. Once quality-checked, your replacement in Size [NEW SIZE] will ship immediately.\n\nWarm regards,\nCustomer Support · VIRSA GHAR",
  },
  {
    id: "tech-ticket-update",
    group: "Tech & Support",
    deptKey: "tech_support",
    label: "Support Enquiry Update & Resolution",
    recipientType: "customer",
    recommendedFrom: "support@virsaghar.shop",
    subject: "Update on Your VIRSA GHAR Support Request",
    message:
      "Sat Sri Akal [Name],\n\nThank you for your patience while we looked into your enquiry regarding [Topic / Order #].\n\n[Insert resolution details here]\n\nIf you need any further help, simply reply to this email or reach us via the WhatsApp button on www.virsaghar.shop.\n\nWarm regards,\nTech & Support · VIRSA GHAR",
  },

  // --- INVENTORY & DISPATCH ---
  {
    id: "store-packed-dispatch",
    group: "Inventory & Dispatch",
    deptKey: "inventory_dispatch",
    label: "Order Packed & Ready for Courier Pickup",
    recipientType: "customer",
    recommendedFrom: "orders@virsaghar.shop",
    subject: "Your VIRSA GHAR Order [ORDER #] Is Packed!",
    message:
      "Sat Sri Akal [Name],\n\nGreat news — your VIRSA GHAR pair(s) for Order [ORDER #] have passed quality inspection and are carefully packed for courier pickup.\n\nYou will receive your live tracking number as soon as our courier partner scans the parcel.\n\nWarm regards,\nInventory & Dispatch · VIRSA GHAR",
  },
  {
    id: "store-shipped-awb",
    group: "Inventory & Dispatch",
    deptKey: "inventory_dispatch",
    label: "Order Shipped with AWB Tracking Number",
    recipientType: "customer",
    recommendedFrom: "orders@virsaghar.shop",
    subject: "Dispatched: Track Your VIRSA GHAR Order [ORDER #]",
    message:
      "Sat Sri Akal [Name],\n\nYour VIRSA GHAR order [ORDER #] has been dispatched!\n\n• Courier Partner: [Courier Name]\n• Tracking / AWB Number: [AWB NUMBER]\n• Track Online: https://www.virsaghar.shop/track-order\n\nThank you for walking with our Virsa.\n\nWarm regards,\nDispatch Team · VIRSA GHAR",
  },
  {
    id: "store-back-in-stock",
    group: "Inventory & Dispatch",
    deptKey: "inventory_dispatch",
    label: "Requested Size Back in Stock Alert",
    recipientType: "customer",
    recommendedFrom: "store@virsaghar.shop",
    subject: "Back in Stock: Your VIRSA GHAR Pair in Size [SIZE]",
    message:
      "Sat Sri Akal [Name],\n\nYou asked us to notify you when [Product Name] in Size [SIZE] became available again — it is back in stock in limited pairs!\n\nShop your pair before it sells out: https://www.virsaghar.shop/products/[slug]\n\nWarm regards,\nInventory Team · VIRSA GHAR",
  },
  {
    id: "store-low-stock-internal",
    group: "Inventory & Dispatch",
    deptKey: "inventory_dispatch",
    label: "Low-Stock Replenishment Alert (Internal)",
    recipientType: "team",
    recommendedFrom: "store@virsaghar.shop",
    subject: "Low-Stock Replenishment Alert — Fast-Moving Sizes",
    message:
      "Hi Leadership & Brand Team,\n\nThe following bestsellers have dropped below our minimum threshold and require restock scheduling:\n• [Product Name] — Sizes [X, Y]\n• [Product Name] — Sizes [Z]\n\nPlease advise on upcoming production batch quantities.\n\nRegards,\nInventory & Dispatch · VIRSA GHAR",
  },

  // --- FINANCE & ACCOUNTS ---
  {
    id: "fin-refund-processed",
    group: "Finance & Accounts",
    deptKey: "finance_accounts",
    label: "Refund Processed & Bank Credit Timeline",
    recipientType: "customer",
    recommendedFrom: "finance@virsaghar.shop",
    subject: "Refund Processed — VIRSA GHAR Order [ORDER #]",
    message:
      "Sat Sri Akal [Name],\n\nYour refund for Order [ORDER #] has been processed cleanly.\n\n• Refund Amount: ₹[AMOUNT]\n• Reference ID: [REF / UTR]\n• Expected Bank Credit: 5–7 business days to your original payment method.\n\nLet us know if you need any assistance.\n\nWarm regards,\nFinance & Accounts · VIRSA GHAR",
  },
  {
    id: "fin-cod-confirm",
    group: "Finance & Accounts",
    deptKey: "finance_accounts",
    label: "COD Order Verification Before Dispatch",
    recipientType: "customer",
    recommendedFrom: "order@virsaghar.shop",
    subject: "Confirm Your Cash on Delivery Order [ORDER #] — VIRSA GHAR",
    message:
      "Sat Sri Akal [Name],\n\nThank you for placing Cash on Delivery Order [ORDER #] (Payable Amount: ₹[AMOUNT]).\n\nPlease reply 'YES' to confirm your delivery address and mobile availability so our dispatch team can hand over your parcel promptly.\n\nWarm regards,\nOrder Verification · VIRSA GHAR",
  },
  {
    id: "fin-tax-invoice",
    group: "Finance & Accounts",
    deptKey: "finance_accounts",
    label: "Order Receipt / Tax Invoice Details",
    recipientType: "customer",
    recommendedFrom: "finance@virsaghar.shop",
    subject: "Payment Receipt & Order Summary — [ORDER #]",
    message:
      "Sat Sri Akal [Name],\n\nHere are the payment and billing details for your VIRSA GHAR purchase:\n• Order Number: [ORDER #]\n• Total Paid: ₹[AMOUNT] (INR)\n• Payment Mode: [Razorpay / UPI / COD]\n\nThank you for shopping with VIRSA GHAR.\n\nWarm regards,\nFinance & Accounts · VIRSA GHAR",
  },
  {
    id: "fin-cancellation-settled",
    group: "Finance & Accounts",
    deptKey: "finance_accounts",
    label: "Order Cancellation & Reversal Notice",
    recipientType: "customer",
    recommendedFrom: "finance@virsaghar.shop",
    subject: "Order [ORDER #] Cancellation Confirmed — VIRSA GHAR",
    message:
      "Sat Sri Akal [Name],\n\nAs requested, Order [ORDER #] has been cancelled prior to dispatch.\n\nIf prepaid, a full refund of ₹[AMOUNT] has been initiated to your original payment source and should reflect within 5–7 business days.\n\nWarm regards,\nFinance & Accounts · VIRSA GHAR",
  },
];

export function AdminEmailsView({
  user,
  onStatusBanner,
}: {
  user: AuthUser;
  onStatusBanner: (msg: string) => void;
}) {
  const [emails, setEmails] = useState<SentEmailRow[]>([]);
  const [senderOptions, setSenderOptions] = useState<SenderOption[]>([]);
  const [fromEmail, setFromEmail] = useState("");
  const [teamRecipients, setTeamRecipients] = useState<
    { name: string; email: string; title: string }[]
  >([]);
  const [customerRecipients, setCustomerRecipients] = useState<
    { name: string; email: string }[]
  >([]);

  const [recipientType, setRecipientType] = useState<"custom" | "customer" | "team">("custom");
  const [selectedTemplateId, setSelectedTemplateId] = useState("blank");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const isExecutive = user.role === "admin";
  const userDept = user.department || (isExecutive ? "executive" : "brand_marketing");

  const visibleTemplates = useMemo(() => {
    const filtered = EMAIL_TEMPLATES.filter((t) => !t.execOnly || isExecutive);
    const groupOrder: EmailTemplate["group"][] = isExecutive
      ? [
          "General",
          "Executive & Onboarding (CEO / COO)",
          "Brand & Marketing",
          "Tech & Support",
          "Inventory & Dispatch",
          "Finance & Accounts",
        ]
      : [
          "General",
          ...(
            [
              ["brand_marketing", "Brand & Marketing"],
              ["tech_support", "Tech & Support"],
              ["inventory_dispatch", "Inventory & Dispatch"],
              ["finance_accounts", "Finance & Accounts"],
            ] as [DepartmentKey, EmailTemplate["group"]][]
          )
            .sort(([a], [b]) => (a === userDept ? -1 : b === userDept ? 1 : 0))
            .map(([, label]) => label),
        ];

    return groupOrder
      .map((grp) => ({
        group: grp,
        items: filtered.filter((t) => t.group === grp),
      }))
      .filter((g) => g.items.length > 0);
  }, [isExecutive, userDept]);

  const applyTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tpl = EMAIL_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setSubject(tpl.subject);
    setMessage(tpl.message);
    if (tpl.recipientType) {
      setRecipientType(tpl.recipientType);
    }
    if (tpl.recommendedFrom) {
      const match = senderOptions.find(
        (o) => o.email.toLowerCase() === tpl.recommendedFrom?.toLowerCase()
      );
      if (match) setFromEmail(match.email);
    }
  };

  const loadEmails = useCallback(async () => {
    const res = await fetch("/api/admin/emails", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as {
        emails: SentEmailRow[];
        senderOptions?: SenderOption[];
        defaultSenderEmail?: string;
        teamRecipients: { name: string; email: string; title: string }[];
        customerRecipients: { name: string; email: string }[];
      };
      setEmails(d.emails || []);
      setSenderOptions(d.senderOptions || []);
      setFromEmail((prev) => prev || d.defaultSenderEmail || d.senderOptions?.[0]?.email || "");
      setTeamRecipients(d.teamRecipients || []);
      setCustomerRecipients(d.customerRecipients || []);
    }
  }, []);

  useEffect(() => {
    void loadEmails();
  }, [loadEmails]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/admin/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromEmail,
          to,
          subject,
          message,
          recipientType,
        }),
      });
      const d = (await res.json()) as {
        ok?: boolean;
        status?: string;
        detail?: string;
        error?: string;
      };
      if (res.ok && d.ok) {
        onStatusBanner(`Email dispatched from ${fromEmail || "VIRSA GHAR"} to ${to}.`);
        setTo("");
        setSubject("");
        setMessage("");
        setSelectedTemplateId("blank");
      } else {
        onStatusBanner(d.error || d.detail || `Email status: ${d.status || "failed"}`);
      }
      void loadEmails();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
            Outbound Mail via Resend
          </p>
          <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
            Send Email
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadEmails()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-200 text-xs font-medium hover:border-charcoal"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Log</span>
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Email Composer */}
        <form onSubmit={handleSend} className={`${cardCls} lg:col-span-5 p-6 space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Mail className="w-4 h-4 text-maroon" />
              Compose Email
            </h2>
            {fromEmail && (
              <span className="text-[10px] text-maroon font-medium truncate max-w-[180px]">
                {fromEmail}
              </span>
            )}
          </div>

          {/* Sender Address Picker */}
          {senderOptions.length > 0 && (
            <label className="block">
              <span className="block pb-1 text-[11px] font-medium text-neutral-600">
                Send From
              </span>
              <select
                value={fromEmail}
                onChange={(e) => setFromEmail(e.target.value)}
                className={inputCls}
              >
                {Array.from(new Set(senderOptions.map((o) => o.group))).map((grp) => (
                  <optgroup key={grp} label={grp}>
                    {senderOptions
                      .filter((o) => o.group === grp)
                      .map((o) => (
                        <option key={o.email} value={o.email}>
                          {o.label}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )}

          {/* Recipient Type Switcher */}
          <div className="grid grid-cols-3 gap-1.5 bg-[#FAF8F4] p-1 rounded-xl border border-neutral-200 text-xs">
            {(
              [
                ["custom", "Anyone"],
                ["customer", "Customer"],
                ["team", "Team"],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setRecipientType(val);
                  setTo("");
                }}
                className={`py-1.5 rounded-lg font-medium transition-colors ${
                  recipientType === val
                    ? "bg-charcoal text-ivory"
                    : "text-neutral-600 hover:text-charcoal"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {recipientType === "customer" && customerRecipients.length > 0 && (
            <select
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className={inputCls}
            >
              <option value="">Select Registered Customer...</option>
              {customerRecipients.map((c) => (
                <option key={c.email} value={c.email}>
                  {c.name} ({c.email})
                </option>
              ))}
            </select>
          )}

          {recipientType === "team" && teamRecipients.length > 0 && (
            <select
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className={inputCls}
            >
              <option value="">Select Team Member...</option>
              {teamRecipients.map((m) => (
                <option key={m.email} value={m.email}>
                  {m.name} — {m.title} ({m.email})
                </option>
              ))}
            </select>
          )}

          <input
            type="email"
            required
            placeholder="Recipient email address..."
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={inputCls}
          />

          <label className="block">
            <span className="block pb-1 text-[11px] font-medium text-neutral-600">
              Email Template ({visibleTemplates.reduce((acc, g) => acc + g.items.length, 0)} available)
            </span>
            <select
              value={selectedTemplateId}
              onChange={(e) => applyTemplate(e.target.value)}
              className={inputCls}
            >
              {visibleTemplates.map((grp) => (
                <optgroup key={grp.group} label={grp.group}>
                  {grp.items.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <input
            required
            placeholder="Email Subject *"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className={inputCls}
          />

          <textarea
            rows={7}
            required
            placeholder="Write your message (sent with VIRSA GHAR branded header & footer)..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className={inputCls}
          />

          <button
            type="submit"
            disabled={sending}
            className="w-full py-2.5 rounded-xl bg-maroon text-ivory hover:bg-maroon-dark text-xs uppercase tracking-[0.16em] font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sending ? "Sending..." : "Send Email"}</span>
          </button>
        </form>

        {/* Sent Emails Log */}
        <div className={`${cardCls} lg:col-span-7 p-6 space-y-4`}>
          <h2 className="text-sm font-semibold">Sent Emails ({emails.length})</h2>
          {emails.length === 0 ? (
            <p className="text-xs text-neutral-500 py-8 text-center">
              Emails sent to customers, staff, or external contacts appear here with delivery status.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {emails.map((em) => (
                <div key={em.id} className="py-3.5 space-y-1 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-charcoal">{em.subject}</p>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                        em.status === "sent"
                          ? "bg-emerald-50 text-emerald-700"
                          : em.status === "skipped_test_domain"
                          ? "bg-neutral-100 text-neutral-600"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {em.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    From: <strong className="text-maroon">{em.sender_email}</strong> · To:{" "}
                    <strong className="text-charcoal">{em.recipient_email}</strong> · By{" "}
                    {em.sender_name} · {em.created_at.slice(0, 16).replace("T", " ")}
                  </p>
                  <p className="text-neutral-600 line-clamp-2">{em.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
