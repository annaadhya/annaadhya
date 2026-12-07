/**
 * Policy content — the four customer-facing policy documents, typed and
 * maintainable. Presentation lives in components/policy/*; this file is the
 * single place the business edits wording.
 *
 * TRUTH RULES (hard requirement from the owner):
 *  - every claim must be supportable: the business rules below were set by the
 *    owner (final sale, no cancellations, 48-hour genuine-case claims, refunds
 *    within 7 days, delivery up to 7 days across India), real checkout/settings
 *    behaviour, or the published FAQ lines.
 *  - figures the owner configures in Admin → Settings (shipping fee, free
 *    threshold) are rendered LIVE from public settings, never hardcoded.
 *  - no invented specifics: concierge phone numbers, courier SLAs beyond the
 *    owner's stated window, certification numbers, or contact emails — the
 *    support email renders from settings and the contact page carries it.
 */

export type PolicyIconKey =
  | "truck"
  | "package"
  | "shield"
  | "lock"
  | "pen"
  | "calendar"
  | "headset"
  | "circleCheck"
  | "circleAlert"
  | "clock"
  | "mapPin"
  | "mail"
  | "sparkles"
  | "leaf"
  | "sprout"
  | "droplet"
  | "flower"
  | "wallet"
  | "badgeCheck"
  | "landmark"
  | "idCard"
  | "recycle"
  | "sun"
  | "house"
  | "refresh"
  | "gift"
  | "xCircle"
  | "alert";

/** A "tone" only shifts the accent colour of a card icon — meaning is always
 *  carried by text, never colour alone. */
export type PolicyTone = "primary" | "secondary" | "gold";

export type PolicyBlock =
  /** Paragraph; **bold** spans render with the established inline renderer. */
  | { type: "p"; text: string }
  | { type: "list"; icon?: "check" | "plain"; items: { title?: string; text: string }[] }
  | {
      type: "cards";
      cols: 2 | 3;
      items: { icon: PolicyIconKey; title: string; text: string; tone?: PolicyTone }[];
    }
  | { type: "note"; icon: PolicyIconKey; title?: string; text: string }
  | { type: "table"; head: string[]; rows: string[][]; footnote?: string }
  | { type: "steps"; title: string; intro: string; items: { label: string; text: string }[] }
  | { type: "banner"; icon: PolicyIconKey; title: string; text: string }
  /** Shipping tiers rendered LIVE from public settings (never hardcoded figures). */
  | { type: "shippingTiers" }
  /** Closing support panel; routes to the real contact workflow. */
  | { type: "contactPanel"; text: string };

export type PolicySection = {
  /** Stable anchor id (TOC + scroll targets). */
  id: string;
  /** Small caps kicker above the heading, e.g. "01 • Charter". */
  eyebrow: string;
  title: string;
  /** Optional short label for the table of contents; falls back to the title. */
  toc?: string;
  blocks: PolicyBlock[];
};

export type PolicyDoc = {
  slug: "shipping" | "returns" | "privacy" | "terms";
  title: string;
  /** Label on the shared policy-switcher chips. */
  shortLabel: string;
  /** Meta description + sibling-card summary. */
  description: string;
  /** Editorial paragraph under the H1. */
  lede: string;
  /** Eyebrow topic, e.g. "Our Policies • Shipping". */
  eyebrowTopic: string;
  /** Review date shown in the header chip. */
  updated: string;
  /** Aside help card (title, kicker, text) — differences are intentional. */
  help: { title: string; kicker: string; text: string };
  /** Aside single-origin assurance note (grounded per policy). */
  assurance: { icon: PolicyIconKey; text: string };
  /** Bottom related-policies band title — differs per design. */
  relatedTitle: string;
  /** Preselect for the real contact form deep link, if useful. */
  contactEnquiry?: string;
  sections: PolicySection[];
};

/** Date the business last reviewed and published these policies. */
const REVIEWED = "2026-12-07";

export const POLICIES: Record<string, PolicyDoc> = {
  shipping: {
    slug: "shipping",
    title: "Shipping & Dispatch Policy",
    shortLabel: "Shipping Policy",
    description:
      "How Annaadhya orders are prepared for dispatch, our up-to-7-day delivery promise across India, what shipping costs, and where to get help with a shipment.",
    lede: "How your order moves from our packing table in Meerut, Uttar Pradesh to your doorstep — prepared within 2–3 working days, delivered anywhere in India in up to 7 days, with tracking you can actually open.",
    eyebrowTopic: "Shipping",
    updated: REVIEWED,
    help: {
      title: "Need Dispatch Help?",
      kicker: "Shipping desk",
      text: "Have a question about a parcel in transit, or a special note for your delivery? Write to us and we will pick it up from there.",
    },
    assurance: {
      icon: "package",
      text: "Natural goods are packed to withstand normal transit conditions — honey can crystallise in cold weather and dry fruits are sensitive to heat, so cushioning matters.",
    },
    relatedTitle: "Related Safeguards & Support",
    contactEnquiry: "Shipping and Delivery",
    sections: [
      {
        id: "overview",
        eyebrow: "01 • Charter",
        title: "Dispatch Overview",
        toc: "1. Dispatch Overview",
        blocks: [
          {
            type: "p",
            text: "We ship across India — and only India. Every order is prepared after your payment is confirmed, parcels leave us within **2–3 working days**, and delivery anywhere in the country takes **up to 7 days**. One window, published openly rather than promised secretly.",
          },
          {
            type: "p",
            text: "Because these are natural pantry goods, we pack to withstand normal transit conditions. This policy explains how orders move from confirmation to your doorstep, what the delivery window means, and what to do if something goes wrong.",
          },
          {
            type: "cards",
            cols: 3,
            items: [
              {
                icon: "clock",
                title: "Delivered in Up to 7 Days",
                text: "Delivery anywhere in India takes up to 7 days from payment confirmation.",
                tone: "primary",
              },
              {
                icon: "package",
                title: "Protective Packing",
                text: "Parcels are packed to withstand normal transit conditions.",
                tone: "secondary",
              },
              {
                icon: "mapPin",
                title: "Pre-Payment Checks",
                text: "If a pincode cannot be served, checkout tells you before you pay.",
                tone: "gold",
              },
            ],
          },
        ],
      },
      {
        id: "order-processing",
        eyebrow: "02 • Preparation",
        title: "Order Processing & Packing",
        toc: "2. Order Processing & Packing",
        blocks: [
          { type: "p", text: "Here is what happens between the moment you pay and the moment your parcel is handed to a courier partner:" },
          {
            type: "list",
            icon: "check",
            items: [
              {
                title: "Payment Confirmation:",
                text: "an order is accepted when we confirm it after successful payment verification. Until then nothing is packed or charged for dispatch.",
              },
              {
                title: "Preparation & Dispatch:",
                text: "orders are prepared and handed to our courier partner within **2–3 working days** of payment confirmation.",
              },
              {
                title: "Review Before You Pay:",
                text: "orders cannot be cancelled once placed — payment confirmation sends your parcel straight into preparation — so please double-check your bag and delivery address before paying.",
              },
            ],
          },
          {
            type: "note",
            icon: "leaf",
            title: "Natural batch variation:",
            text: "our products are natural and vary from batch to batch in colour, texture and aroma. Product pages state what is verified and what is pending verification — packing never changes what is inside the jar.",
          },
        ],
      },
      {
        id: "shipping-delivery-info",
        eyebrow: "03 • Logistics & Transit",
        title: "Shipping & Delivery Timelines",
        toc: "3. Shipping Timelines & Pan-India",
        blocks: [
          {
            type: "p",
            text: "One window governs every order: **up to 7 days from payment confirmation, anywhere in India**. Here is how that window is spent:",
          },
          {
            type: "table",
            head: ["Stage", "Window"],
            rows: [
              ["Dispatch preparation", "2–3 working days from payment confirmation"],
              ["Delivery, anywhere in India", "within up to 7 days of payment confirmation"],
            ],
            footnote:
              "*The 7-day window starts when your payment is confirmed, not when you begin checkout. Remote pincodes can occasionally take the full window — if a parcel looks stuck, contact us and we will follow it up with the courier partner.",
          },
        ],
      },
      {
        id: "shipping-charges",
        eyebrow: "04 • Tariffs & Complimentary Tier",
        title: "Shipping Charges & Complimentary Tier",
        toc: "4. Rates & Complimentary Tier",
        blocks: [
          {
            type: "p",
            text: "We believe in honest, upfront pricing with no surprise fees at checkout — and nothing extra to pay on delivery. The figures below are read **live from the store's settings** — the same values that power the cart progress card and checkout, so this page can never drift from what you actually pay.",
          },
          { type: "shippingTiers" },
        ],
      },
      {
        id: "shipment-tracking",
        eyebrow: "05 • Transparency",
        title: "Shipment Tracking & Notifications",
        toc: "5. Tracking & Notifications",
        blocks: [
          {
            type: "p",
            text: "We do not run automated SMS or email dispatch alerts — so we will not pretend you will get one. What you get instead is a tracking reference that lives on your order, where it can always be found:",
          },
          {
            type: "cards",
            cols: 2,
            items: [
              {
                icon: "circleCheck",
                title: "Tracking on Your Order Page",
                text: "Once a shipment is booked, its courier reference (AWB) is recorded on your order in Your Account, with a Track Shipment button that opens the courier's public tracking page.",
              },
              {
                icon: "refresh",
                title: "Corrections Stay Current",
                text: "If the courier reference is ever corrected or added late, the tracking link on your order page always opens the latest one — no stale numbers.",
              },
            ],
          },
          {
            type: "p",
            text: "You can also paste the AWB number directly into the carrier's own tracking site — the link on your order page goes to exactly that public page.",
          },
        ],
      },
      {
        id: "delivery-issues",
        eyebrow: "06 • Address & Coverage",
        title: "Delivery Issues & Non-Serviceable PIN Codes",
        toc: "6. Remote & Non-Serviceable Hubs",
        blocks: [
          {
            type: "p",
            text: "We endeavour to deliver across India, but occasional local courier conditions mean some remote pincodes may not be serviceable. A few practical habits prevent most delivery issues:",
          },
          {
            type: "list",
            icon: "plain",
            items: [
              {
                title: "PIN Code Pre-Check:",
                text: "enter your accurate 6-digit PIN code at checkout — if it cannot be served, checkout tells you before payment.",
              },
              {
                title: "Address Accuracy:",
                text: "double-check the full delivery address and an active phone number before paying; couriers use them to reach you.",
              },
              {
                title: "Parcels Not Arriving:",
                text: "if your parcel has not arrived within the estimated window, contact us with your order number and we will check with the courier partner.",
              },
            ],
          },
        ],
      },
      {
        id: "damaged-deliveries",
        eyebrow: "07 • Transit Guarantee",
        title: "Incorrect or Damaged Deliveries",
        toc: "7. Transit Damages (48-Hr Protocol)",
        blocks: [
          {
            type: "p",
            text: "We honour the sanctity of food. Parcels are packed to withstand normal transit conditions, but rough handling can occasionally occur — a broken jar, a leaking seal, or simply not the item you ordered. If your parcel arrives damaged or wrong, here is the path we publish:",
          },
          {
            type: "steps",
            title: "The 48-Hour Notification Protocol",
            intro:
              "If your parcel arrives broken, damaged or incorrect, contact us **within 48 hours of delivery** — this is the window our returns policy commits to:",
            items: [
              {
                label: "Step 01 • Document",
                text: "Capture clear photographs of the outer carton, the shipping label, and the damaged item.",
              },
              {
                label: "Step 02 • Transmit",
                text: "Send them with your order number through our contact page — every enquiry is recorded and reviewed.",
              },
              {
                label: "Step 03 • Resolution",
                text: "Approved cases are refunded in full, including shipping — and the payment is returned within 7 days through the original payment provider.",
              },
            ],
          },
          {
            type: "p",
            text: "Kindly keep the original container and shipping box until our team confirms the case is closed.",
          },
        ],
      },
      {
        id: "contact-support",
        eyebrow: "08 • Direct Touchpoint",
        title: "Contact and Support",
        toc: "8. Support & Estate Concierge",
        blocks: [
          {
            type: "p",
            text: "Have a special request, a gifting inquiry, a bulk dispatch schedule, or a question about an order in transit? Our team is one message away:",
          },
          {
            type: "contactPanel",
            text: "Every enquiry is recorded, and we reply within one working day, Monday to Saturday. Shipping questions arrive pre-tagged so they reach the right desk first.",
          },
        ],
      },
    ],
  },

  returns: {
    slug: "returns",
    title: "Returns & Refunds Policy",
    shortLabel: "Returns & Refunds",
    description:
      "Sales are final once delivered — no returns, exchanges or replacements — except genuine cases like a broken jar or a wrong item, claimed within 48 hours and refunded within 7 days.",
    lede: "Our returns rule is simple and honest: we do not accept returns once a product is sold. The only exceptions are genuine problems — a broken jar, transit damage, or a product that is not what you ordered — and for those, we make it right.",
    eyebrowTopic: "Returns & Refunds",
    updated: REVIEWED,
    help: {
      title: "Immediate Assistance",
      kicker: "Resolution desk",
      text: "Our team can explain the resolution steps, help you locate your order number, or look into a delivery that has gone quiet.",
    },
    assurance: {
      icon: "badgeCheck",
      text: "Approved genuine claims are refunded in full — including shipping — and the payment is returned within 7 days.",
    },
    relatedTitle: "Complementary Guidelines",
    contactEnquiry: "Return or Refund",
    sections: [
      {
        id: "overview",
        eyebrow: "01 • Charter",
        title: "Final Sale, With Honest Exceptions",
        toc: "1. Final Sale & Exceptions",
        blocks: [
          {
            type: "p",
            text: "Every jar, pouch and hamper we sell is food. Once an order is delivered, the sale is **final** — we do not accept returns, exchanges or replacements as a general rule. We say this plainly rather than hiding it in a footnote.",
          },
          {
            type: "p",
            text: "The exceptions are for genuine problems, not preferences: if a jar arrives broken, a parcel arrives damaged, or the product is not what you ordered, we make it right — fully, and within clear timelines.",
          },
          {
            type: "cards",
            cols: 3,
            items: [
              {
                icon: "xCircle",
                title: "Final Sale",
                text: "Once delivered, orders cannot be returned, exchanged or replaced.",
                tone: "primary",
              },
              {
                icon: "circleCheck",
                title: "Genuine Exceptions",
                text: "Broken jars, transit damage and wrong items — claimed within 48 hours of delivery.",
                tone: "secondary",
              },
              {
                icon: "wallet",
                title: "Refund in 7 Days",
                text: "Approved claims are refunded in full, including shipping, within 7 days.",
                tone: "gold",
              },
            ],
          },
        ],
      },
      {
        id: "return-eligibility",
        eyebrow: "02 • Standards",
        title: "What Counts as a Genuine Case",
        toc: "2. Genuine Cases",
        blocks: [
          {
            type: "p",
            text: "Because these are food products, our exceptions are built around food safety — and around what we can honestly verify:",
          },
          {
            type: "list",
            icon: "check",
            items: [
              {
                title: "Broken or damaged in transit:",
                text: "a jar cracked or shattered, a seal leaking, contents spilled — photograph it and claim within 48 hours of delivery.",
              },
              {
                title: "Wrong or changed product:",
                text: "you received an item different from the one you ordered — claim within 48 hours of delivery with a photograph.",
              },
              {
                title: "Everything else is final:",
                text: "change of mind, taste preference, a duplicate order or a change of plans — no returns, exchanges or replacements.",
              },
            ],
          },
          {
            type: "note",
            icon: "leaf",
            title: "Why no change-of-mind returns:",
            text: "once food has left our custody we cannot verify how it was stored or handled, and it cannot responsibly re-enter our stock. The rule protects every customer who receives a parcel after yours.",
          },
        ],
      },
      {
        id: "damaged-items",
        eyebrow: "03 • Resolution",
        title: "Damaged, Broken, or Incorrect Items",
        toc: "3. Damaged or Incorrect Items",
        blocks: [
          {
            type: "p",
            text: "Our goods travel in protective transit packaging, but couriers are not gentle everywhere. If something reaches you broken, leaking or simply not what you ordered:",
          },
          {
            type: "list",
            icon: "check",
            items: [
              {
                title: "Photographs:",
                text: "capture clear photographs of the outer carton and the affected items — these carry your claim.",
              },
              {
                title: "48-hour window:",
                text: "contact us within 48 hours of marked delivery with your order number and the photographs.",
              },
            ],
          },
          {
            type: "note",
            icon: "package",
            text: "Please keep the original container, seals and shipping box until we confirm the case is closed — they are part of the record.",
          },
        ],
      },
      {
        id: "resolution-request",
        eyebrow: "04 • Procedure",
        title: "How to Submit a Resolution Request",
        toc: "4. Submitting a Request",
        blocks: [
          {
            type: "p",
            text: "To ensure timely review by our team, please complete these four straightforward steps within 48 hours of marked delivery:",
          },
          {
            type: "steps",
            title: "The Resolution Sequence",
            intro: "Four steps, in this order:",
            items: [
              {
                label: "Step 01 • Document",
                text: "Capture 2–3 clear photographs: outer carton, shipping label, and the item as it arrived.",
              },
              {
                label: "Step 02 • Locate",
                text: "Find your order number in Your Account → Orders — every order carries its own reference.",
              },
              {
                label: "Step 03 • Contact",
                text: "Send everything through our contact page with the 'Return or Refund' enquiry type — it arrives pre-tagged for the right desk.",
              },
              {
                label: "Step 04 • Review",
                text: "We review the claim against the published policy and confirm the outcome. A submitted request is a claim under review, not an automatic approval — we will not pretend otherwise.",
              },
            ],
          },
        ],
      },
      {
        id: "refund-timelines",
        eyebrow: "05 • Timelines",
        title: "Refund Timelines",
        toc: "5. Refund Timelines",
        blocks: [
          {
            type: "p",
            text: "When a genuine case is approved, your payment is returned — the full amount, including shipping — **within 7 days of approval**. Refunds are recorded through the original payment provider:",
          },
          {
            type: "table",
            head: ["How you paid", "Where the refund goes", "Window"],
            rows: [
              ["Prepaid (payment gateway)", "Original payment method", "Within 7 days of approval"],
              ["Cash on delivery (when enabled)", "Bank transfer to the account you nominate", "Within 7 days of approval"],
            ],
            footnote:
              "*The 7-day window is our commitment once a claim is approved; your bank can take a further day or two to post the credit on a statement.",
          },
        ],
      },
      {
        id: "cancellation",
        eyebrow: "06 • Cancellation",
        title: "No Order Cancellations",
        toc: "6. No Cancellations",
        blocks: [
          {
            type: "p",
            text: "An order, once placed, **cannot be cancelled** — payment confirmation sends it straight into preparation for dispatch. We pack food-grade parcels quickly, so please review your bag and delivery address carefully before paying.",
          },
          {
            type: "list",
            icon: "check",
            items: [
              {
                title: "Payment didn't go through?",
                text: "then no order exists and nothing was charged — simply place the order again when you're ready.",
              },
              {
                title: "We made an error:",
                text: "in the rare case of a stock or pricing mistake on our side, we cancel the order ourselves and refund you in full within 7 days.",
              },
              {
                title: "Something wrong on arrival:",
                text: "the 48-hour genuine-case path above is your remedy — it exists precisely because cancellations do not.",
              },
            ],
          },
        ],
      },
      {
        id: "special-conditions",
        eyebrow: "07 • Nuances",
        title: "Items with Special Conditions & Gifting",
        toc: "7. Special Cases & Gifting",
        blocks: [
          { type: "p", text: "Certain presents and seasonal harvests carry their own considerations, stated here rather than discovered at checkout:" },
          {
            type: "cards",
            cols: 2,
            items: [
              {
                icon: "gift",
                title: "Gift Orders",
                text: "Our curated gift collection is in preparation. Gifting enquiries — including business gifting — are handled through the contact page with the gifting enquiry type.",
                tone: "primary",
              },
              {
                icon: "sun",
                title: "Seasonal Batches",
                text: "Natural products vary from batch to batch in colour, texture and aroma; product pages state what is verified and what is pending verification.",
                tone: "gold",
              },
            ],
          },
        ],
      },
      {
        id: "support-escalation",
        eyebrow: "08 • Direct Touchpoint",
        title: "Direct Support",
        toc: "8. Direct Support",
        blocks: [
          {
            type: "p",
            text: "Should a resolution need a human conversation, start with the contact page — there is no hidden escalation maze to navigate:",
          },
          {
            type: "contactPanel",
            text: "Every enquiry is recorded, and we reply within one working day, Monday to Saturday. Return and refund questions arrive pre-tagged so nothing gets lost in a shared inbox.",
          },
        ],
      },
    ],
  },

  privacy: {
    slug: "privacy",
    title: "Privacy Policy",
    shortLabel: "Privacy Policy",
    description:
      "What Annaadhya collects, how orders and support use it, which services process it — Razorpay, Google Firebase, our courier partners — and the choices you have over your data.",
    lede: "This policy explains what information the Annaadhya storefront handles when you shop with us, why it is needed, which services process it, and the choices you have.",
    eyebrowTopic: "Privacy",
    updated: REVIEWED,
    help: {
      title: "Privacy Questions?",
      kicker: "Data requests",
      text: "Ask anything about the data described here, or request changes to your profile and data — the message form records every request.",
    },
    assurance: {
      icon: "shield",
      text: "We do not sell your personal data. Ever.",
    },
    relatedTitle: "Companion Charters",
    contactEnquiry: "General Enquiry",
    sections: [
      {
        id: "respect",
        eyebrow: "01 • Charter",
        title: "Respect for Person, Disclosure and Data Integrity",
        toc: "1. Respect & Data Integrity",
        blocks: [
          {
            type: "p",
            text: "We collect the minimum needed to run an honest shop: **your name, contact details, delivery addresses and order history** — only what is needed to fulfil your orders and support you.",
          },
          {
            type: "p",
            text: "We handle personal data under the principles of India's **Digital Personal Data Protection Act, 2023**: collected for a clear purpose, used only for that purpose, kept secure, and deleted when it is no longer needed.",
          },
          {
            type: "p",
            text: "The Annaadhya Products website is **owned and operated by Gourav Singhal** (business owner, Meerut, Uttar Pradesh, India), who is responsible for the personal data collected through it. Business, billing and privacy correspondence reaches the owner directly at **gouravji059@gmail.com** or on **+91 9045079963**.",
          },
        ],
      },
      {
        id: "information-collected",
        eyebrow: "02 • Sources & Data Types",
        title: "Information We Collect",
        toc: "2. Information We Collect",
        blocks: [
          {
            type: "cards",
            cols: 2,
            items: [
              {
                icon: "idCard",
                title: "Identity & Delivery Data",
                text: "Your name, contact details and delivery addresses — entered by you, used to fulfil your orders.",
                tone: "primary",
              },
              {
                icon: "wallet",
                title: "Order History",
                text: "What you bought, when, and how it was paid — kept for support and statutory accounting.",
                tone: "gold",
              },
            ],
          },
          {
            type: "list",
            icon: "plain",
            items: [
              {
                title: "Support conversations:",
                text: "messages you send through the contact form are kept so we can answer you and keep a record of what was promised.",
              },
              {
                title: "Newsletter:",
                text: "if you opt in, your email address is kept for occasional product news — and nothing else.",
              },
            ],
          },
          {
            type: "note",
            icon: "lock",
            text: "We never store passwords. Sign-in is handled by Google Firebase Authentication — when you sign in with Google or by email, we receive your verified identifier and basic profile.",
          },
        ],
      },
      {
        id: "how-used",
        eyebrow: "03 • Purpose Limitation",
        title: "How Information Is Used",
        toc: "3. How Information Is Used",
        blocks: [
          {
            type: "list",
            icon: "check",
            items: [
              { title: "Orders:", text: "to process orders, arrange delivery and provide support." },
              { title: "Trust & safety:", text: "to prevent fraud and keep accounts secure." },
              {
                title: "Gift orders:",
                text: "if you send a gift, the recipient's name, address and phone number are used only to deliver it — nothing more.",
              },
              {
                title: "Occasional product news:",
                text: "only with your explicit opt-in — and you can opt out anytime from your account.",
              },
            ],
          },
          {
            type: "p",
            text: "Nothing on this list is a hidden purpose. If a future feature needs data differently, this page is where the change gets recorded first.",
          },
        ],
      },
      {
        id: "disclosures",
        eyebrow: "04 • Transfers",
        title: "Disclosures and Transfers",
        toc: "4. Disclosures & Transfers",
        blocks: [
          {
            type: "p",
            text: "We share data only with the services that make the shop work: **Razorpay** (to process payments), **Google Firebase** (accounts and business records), **our courier partners** (to deliver, booked through Shiprocket), and our **hosting providers**.",
          },
          { type: "p", text: "That is the entire list. No data brokers, no advertising exchanges." },
        ],
      },
      {
        id: "accounts-auth",
        eyebrow: "05 • Authentication",
        title: "Accounts and Authentication",
        toc: "5. Accounts & Authentication",
        blocks: [
          {
            type: "p",
            text: "Sign-in runs on **Google Firebase Authentication** with two methods only: Google sign-in and email-password. There is deliberately no phone-number registration and no OTP flow — fewer identifiers collected, fewer to protect.",
          },
          {
            type: "p",
            text: "Session handling is delegated to Firebase; our own servers never see or store your password.",
          },
        ],
      },
      {
        id: "cookies",
        eyebrow: "06 • Browser Storage",
        title: "Cookies and Similar Technologies",
        toc: "6. Cookies & Browser Storage",
        blocks: [
          {
            type: "p",
            text: "We keep this section short because our usage is short. The storefront uses only the browser storage it needs to function:",
          },
          {
            type: "list",
            icon: "plain",
            items: [
              { title: "Your cart and wishlist:", text: "stored locally in your own browser — they are not uploaded anywhere until you sign in and place an order." },
              { title: "Your sign-in session:", text: "handled by Firebase Authentication." },
            ],
          },
          {
            type: "note",
            icon: "xCircle",
            text: "We do not run advertising trackers or third-party analytics on this site. If that ever changes, this section will describe it before it happens.",
          },
        ],
      },
      {
        id: "third-party-services",
        eyebrow: "07 • Processors",
        title: "Third-Party Services",
        toc: "7. Third-Party Services",
        blocks: [
          {
            type: "cards",
            cols: 3,
            items: [
              {
                icon: "shield",
                title: "Google Firebase",
                text: "Authentication and data storage for business records.",
                tone: "primary",
              },
              {
                icon: "wallet",
                title: "Razorpay",
                text: "Processes payments and holds your card, UPI or bank details — we never see them.",
                tone: "gold",
              },
              {
                icon: "truck",
                title: "Courier Partners",
                text: "Receive the delivery details needed to bring a parcel to your door; shipments are booked through Shiprocket.",
                tone: "secondary",
              },
            ],
          },
        ],
      },
      {
        id: "non-sale",
        eyebrow: "08 • Pledge",
        title: "Our Strict Non-Sale of Person Data Pledge",
        toc: "8. Non-Sale Pledge",
        blocks: [
          {
            type: "banner",
            icon: "shield",
            title: "We do not sell your personal data. Ever.",
            text: "Not to advertisers, not to data brokers, not to 'partners'. The services listed above receive only what their job requires — nobody receives you.",
          },
        ],
      },
      {
        id: "data-security",
        eyebrow: "09 • Safeguards",
        title: "Data Security",
        toc: "9. Data Security",
        blocks: [
          {
            type: "p",
            text: "Business records are stored in **Google Cloud Firestore**. Access to order records is limited to the team that fulfils your orders and supports you.",
          },
          {
            type: "p",
            text: "We describe our practices plainly instead of making security certifications we have not earned.",
          },
        ],
      },
      {
        id: "retention",
        eyebrow: "10 • Retention",
        title: "Data Retention Schedules",
        toc: "10. Retention Schedules",
        blocks: [
          {
            type: "p",
            text: "We keep order records for statutory accounting periods — businesses in India must, and pretending otherwise would be false comfort.",
          },
          {
            type: "p",
            text: "Your profile and non-transactional data are different: you may request deletion of those from your account page, subject to identity verification.",
          },
        ],
      },
      {
        id: "your-choices",
        eyebrow: "11 • Your Rights",
        title: "Your Choices and Legal Requests",
        toc: "11. Your Choices",
        blocks: [
          {
            type: "cards",
            cols: 3,
            items: [
              {
                icon: "pen",
                title: "Access & Correction",
                text: "Your profile and address book are editable from your account page at any time.",
                tone: "primary",
              },
              {
                icon: "mail",
                title: "Deletion Requests",
                text: "Request deletion of your profile and non-transactional data via the contact page, subject to identity verification.",
                tone: "secondary",
              },
              {
                icon: "circleAlert",
                title: "Marketing Opt-Out",
                text: "Opt out of occasional product news anytime from your account.",
                tone: "gold",
              },
            ],
          },
        ],
      },
      {
        id: "childrens-privacy",
        eyebrow: "12 • Minors",
        title: "Children's Privacy",
        toc: "12. Children's Privacy",
        blocks: [
          {
            type: "p",
            text: "Placing an order requires you to be at least **18 years old**. If you believe a child has provided us personal data, contact us and we will delete it.",
          },
        ],
      },
      {
        id: "policy-updates",
        eyebrow: "13 • Change Control",
        title: "Policy Updates",
        toc: "13. Policy Updates",
        blocks: [
          {
            type: "p",
            text: "If this policy changes in a way that matters, this page is where the change is recorded — and the review date at the top says when it last did.",
          },
        ],
      },
      {
        id: "contact-privacy",
        eyebrow: "14 • Direct Touchpoint",
        title: "Contact & Privacy Requests",
        toc: "14. Contact & Requests",
        blocks: [
          {
            type: "p",
            text: "Use the message form on our contact page for any privacy request — every enquiry is recorded and reviewed. Written requests can also be emailed to the business owner, **Gourav Singhal**, at **gouravji059@gmail.com**, or phoned through on **+91 9045079963**.",
          },
          {
            type: "contactPanel",
            text: "Privacy requests are ordinary enquiries here: recorded, reviewed, and answered within one working day, Monday to Saturday.",
          },
        ],
      },
    ],
  },

  terms: {
    slug: "terms",
    title: "Terms & Conditions",
    shortLabel: "Terms of Service",
    description:
      "The ground rules for ordering from Annaadhya — accounts, orders, prices, payments, no-cancellation and final-sale rules, liability and governing law.",
    lede: "These terms govern your use of the Annaadhya Products website and the orders you place through it.",
    eyebrowTopic: "Terms",
    updated: REVIEWED,
    help: {
      title: "Questions About These Terms?",
      kicker: "Support",
      text: "If any clause below is unclear, ask us through the contact page — an honest answer costs nothing and prevents disputes.",
    },
    assurance: {
      icon: "wallet",
      text: "Prices are in Indian Rupees — the price shown at checkout is the price you pay.",
    },
    relatedTitle: "Companion Standards",
    contactEnquiry: "General Enquiry",
    sections: [
      {
        id: "acceptance",
        eyebrow: "01 • Charter",
        title: "Conclusion and Acceptance",
        toc: "1. Conclusion & Acceptance",
        blocks: [
          {
            type: "p",
            text: "These terms govern your use of the Annaadhya Products website. By placing an order you confirm you are **at least 18 years old** and providing accurate information.",
          },
          {
            type: "p",
            text: "These terms, our Privacy Policy, our Shipping & Dispatch Policy and our Returns & Refunds Policy together form the rules of shopping with Annaadhya. Where the policies overlap, the more specific document governs its own subject.",
          },
        ],
      },
      {
        id: "business-entity",
        eyebrow: "02 • The Business",
        title: "Business Identity & Ownership",
        toc: "2. Business Identity & Ownership",
        blocks: [
          {
            type: "p",
            text: "Annaadhya Products (\"Annaadhya\", \"we\", \"us\" or \"our\") is the brand under which this website trades. The business is **owned and operated by Gourav Singhal**, an individual proprietor based in **Meerut, Uttar Pradesh, India**.",
          },
          {
            type: "p",
            text: "The legal name of the business owner is **Gourav Singhal**. Payments for orders placed on this website are collected into the business owner's bank account, and every order, invoice and payment record is maintained under the same ownership.",
          },
          {
            type: "p",
            text: "The legal contact address on record for business, billing, payment and payment-gateway correspondence is **gouravji059@gmail.com**, and the owner's phone number on record is **+91 9045079963**.",
          },
        ],
      },
      {
        id: "website-use",
        eyebrow: "03 • Conduct",
        title: "Website Use & Account Responsibility",
        toc: "3. Website Use & Accounts",
        blocks: [
          {
            type: "list",
            icon: "check",
            items: [
              {
                title: "Accurate details:",
                text: "keep your profile, addresses and contact details current — they are what couriers and support rely on.",
              },
              {
                title: "Your account:",
                text: "sign-in runs through Google or email; keep your own credentials safe, since actions on your account are taken as you.",
              },
              {
                title: "Fair use:",
                text: "use the storefront for ordinary shopping, not for interference, scraping at scale, or abuse of support workflows.",
              },
            ],
          },
        ],
      },
      {
        id: "artisanal-nature",
        eyebrow: "04 • Product Truth",
        title: "Artisanal Nature & Natural Variations",
        toc: "4. Natural Variations",
        blocks: [
          {
            type: "p",
            text: "We sell **honey, dry fruits and saffron** through our website. Product pages describe each item's pack sizes and price.",
          },
          {
            type: "cards",
            cols: 2,
            items: [
              {
                icon: "droplet",
                title: "Wild Forest Honey",
                text: "Raw and batch-varying — colour, texture and aroma change harvest to harvest; crystallisation in cold weather is natural.",
                tone: "gold",
              },
              {
                icon: "flower",
                title: "Kashmiri Mongra Saffron",
                text: "GI-tagged threads whose potency and hue vary by season; product pages state what is verified.",
                tone: "primary",
              },
            ],
          },
          {
            type: "p",
            text: "Natural products vary batch to batch. Product pages state what is verified and what is pending verification — read them before ordering.",
          },
          {
            type: "note",
            icon: "alert",
            title: "Honey safety:",
            text: "raw honey is a natural food, but it should not be fed to infants under 12 months of age. Store it cool and dry; natural crystallisation is not spoilage.",
          },
        ],
      },
      {
        id: "stock-availability",
        eyebrow: "05 • Inventory",
        title: "Product Information & Stock Availability",
        toc: "5. Product Information & Stock",
        blocks: [
          {
            type: "p",
            text: "Product pages show honest stock states — **in stock, low stock, or out of stock** — computed from real inventory. We do not manufacture scarcity theatre, and we do not take payment for items we cannot ship.",
          },
        ],
      },
      {
        id: "orders",
        eyebrow: "06 • Formation",
        title: "Orders & Acceptance",
        toc: "6. Orders & Acceptance",
        blocks: [
          {
            type: "p",
            text: "An order is accepted when we confirm it after successful payment verification. Until that confirmation, nothing has been contractually accepted — this protects both of us from payment glitches.",
          },
          {
            type: "p",
            text: "In the rare case of pricing or stock errors, we will contact you and cancel with a full refund if you choose not to proceed.",
          },
        ],
      },
      {
        id: "pricing-payment",
        eyebrow: "07 • Money",
        title: "Pricing & Payment",
        toc: "7. Pricing & Payment",
        blocks: [
          {
            type: "p",
            text: "All prices are in **Indian Rupees**. The total shown at checkout — products plus shipping — is the final amount you pay; there is nothing extra to pay on delivery. We may update prices from time to time; the price shown at checkout is the price you pay.",
          },
          {
            type: "list",
            icon: "check",
            items: [
              {
                title: "Payments:",
                text: "processed by Razorpay, our payment gateway partner — UPI, cards, net banking and wallets. We do not see or store your card details.",
              },
              {
                title: "Failed payments:",
                text: "if a payment does not complete, no order is created and nothing is charged — your bag simply waits for you.",
              },
            ],
          },
        ],
      },
      {
        id: "shipping-dispatch",
        eyebrow: "08 • Logistics",
        title: "Shipping, Packaging & Dispatch",
        toc: "8. Shipping & Dispatch",
        blocks: [
          {
            type: "p",
            text: "Orders are prepared for dispatch within **2–3 working days** of payment confirmation, and delivery anywhere in India takes **up to 7 days** from payment confirmation. The full detail — charges, complimentary tiers, tracking — lives in the Shipping & Dispatch Policy.",
          },
          {
            type: "note",
            icon: "truck",
            text: "Shipping charges and the free-shipping threshold are configured by the business and always shown at checkout before you pay.",
          },
        ],
      },
      {
        id: "cancellations-returns",
        eyebrow: "09 • Remedies",
        title: "Cancellations, Returns & Refunds",
        toc: "9. Cancellations & Returns",
        blocks: [
          {
            type: "p",
            text: "Orders cannot be cancelled once placed. Because we sell food, sales are final once delivered — returns, exchanges and replacements are not accepted, except genuine cases: a jar that arrives broken, transit damage, or a product that is not what you ordered, reported within 48 hours of delivery with photographs.",
          },
          {
            type: "p",
            text: "Approved claims are refunded in full, including shipping, and the payment is returned within 7 days. The complete wording is in the Returns & Refunds Policy.",
          },
        ],
      },
      {
        id: "intellectual-property",
        eyebrow: "10 • Ownership",
        title: "Intellectual Property & Trademarks",
        toc: "10. Intellectual Property",
        blocks: [
          {
            type: "p",
            text: "The Annaadhya name, our logo, and the original text, photography and layout of this website belong to the business. Borrowing them without asking is not a compliment we can accept — write to us first; reasonable requests are usually fine.",
          },
        ],
      },
      {
        id: "non-medical",
        eyebrow: "11 • Boundaries",
        title: "Website Content & Non-Medical Disclaimer",
        toc: "11. Non-Medical Disclaimer",
        blocks: [
          {
            type: "banner",
            icon: "leaf",
            title: "Nothing on this site is medical advice.",
            text: "Product descriptions describe origin, handling and taste — they do not diagnose, treat or prevent anything. Traditional associations belong to tradition, not to a claim we make here.",
          },
        ],
      },
      {
        id: "third-party-links",
        eyebrow: "12 • Elsewhere",
        title: "Third-Party Services & Links",
        toc: "12. Third-Party Services & Links",
        blocks: [
          {
            type: "p",
            text: "Some links from this site lead to third parties — courier tracking pages, for example. Their content and terms are theirs; a link is not an endorsement, and their handling of your data is described in their own policies.",
          },
        ],
      },
      {
        id: "liability",
        eyebrow: "13 • Boundaries of Duty",
        title: "Limitation of Liability",
        toc: "13. Limitation of Liability",
        blocks: [
          {
            type: "p",
            text: "To the extent permitted by law, our liability for any claim relating to an order is limited to the order value. Nothing in this clause limits liability that cannot lawfully be limited.",
          },
          {
            type: "p",
            text: "This limit applies to the extent permitted by applicable Indian law, including the protections the Consumer Protection Act, 2019 gives you as a consumer.",
          },
        ],
      },
      {
        id: "changes",
        eyebrow: "14 • Change Control",
        title: "Changes to These Terms",
        toc: "14. Changes to These Terms",
        blocks: [
          {
            type: "p",
            text: "We may update these terms as the business evolves; the price shown at checkout and the terms visible here at the time of your order govern that order. The review date at the top of this page records when the document last changed.",
          },
        ],
      },
      {
        id: "governing-law",
        eyebrow: "15 • Legal Frame",
        title: "Governing Law & Jurisdiction",
        toc: "15. Governing Law",
        blocks: [
          {
            type: "p",
            text: "These terms are governed by the laws of India, and the courts at **Meerut, Uttar Pradesh** have exclusive jurisdiction.",
          },
          {
            type: "note",
            icon: "landmark",
            text: "Most disputes never reach that stage: start with the contact page, and a working day of honest conversation usually settles it.",
          },
        ],
      },
      {
        id: "contact-terms",
        eyebrow: "16 • Direct Touchpoint",
        title: "Contact & Support",
        toc: "16. Contact & Support",
        blocks: [
          {
            type: "p",
            text: "Questions about these terms, an order, or anything else on this page:",
          },
          {
            type: "contactPanel",
            text: "Every enquiry is recorded, and we reply within one working day, Monday to Saturday.",
          },
        ],
      },
    ],
  },
};

export const POLICY_ORDER = ["shipping", "returns", "privacy", "terms"] as const;

export function getPolicy(slug: string): PolicyDoc | undefined {
  return POLICIES[slug];
}
