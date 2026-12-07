/**
 * BUILT-IN PAGE CONTENT DEFAULTS — GENERATED FILE, DO NOT EDIT BY HAND.
 *
 * Regenerate with:  node /home/z/my-project/scripts/gen-page-defaults.mjs
 *
 * Sources (storefront wording mirrored 1:1, so seeding/enabling the CMS never
 * changes the live pages until an admin edits them):
 *   - apps/storefront/src/lib/policies.ts               → shipping, returns, privacy, terms
 *   - apps/storefront/src/lib/faq-content.ts            → faq entries
 *   - apps/storefront/src/app/(shop)/faq/faq-explorer.tsx → faq intro paragraph
 *   - apps/storefront/src/app/(shop)/about/page.tsx     → our-story
 *   - apps/storefront/src/app/(shop)/contact/page.tsx   → contact
 *
 * Mechanical adaptations applied by the generator (no wording changes):
 *   - note/banner block icons dropped (CMS blocks carry no icon field)
 *   - cards item `tone` dropped (CMS carries no tone field)
 *   - policy `contactPanel` → cta { label: "Contact our support team",
 *     href: "/contact", note: <panel text> }
 *   - FAQ entry DOM ids dropped (CMS FaqEntry is {category, question, answer})
 *   - our-story decorative badges/card numbers dropped; contact page excludes
 *     the FAQ accordion, form labels and runtime contact channels.
 */

import type { PageContent } from "@annaadhya/contracts";

/** Defaults for built-in storefront pages. Content mirrors the current
 *  hard-coded storefront wording 1:1 so enabling the CMS never changes the
 *  live pages until an admin edits them. */
export interface BuiltinPageDefault {
  slug: string; // e.g. "our-story", "faq", "shipping", "returns", "privacy", "terms", "contact"
  title: string; // page title as rendered
  pageType: "document" | "faq";
  content: PageContent;
  seo?: { title?: string; description?: string };
}

/* ============================== our-story ============================== */

const OUR_STORY_PAGE: BuiltinPageDefault = {
  "slug": "our-story",
  "title": "Our Story",
  "pageType": "document",
  "content": {
    "kind": "document",
    "lede": "Discover a thoughtful collection of pantry treasures inspired by India’s rich food heritage, where everyday rituals, beautiful ingredients, and the joy of sharing come together.",
    "sections": [
      {
        "id": "story",
        "eyebrow": "The Story of Annaadhya",
        "title": "Rooted in Tradition. Chosen with Care.",
        "blocks": [
          {
            "type": "image",
            "src": "/images/hero-pantry-still-life.webp",
            "alt": "Annaadhya pantry composition with raw wildflower honey, saffron and premium nuts on handmade paper",
            "caption": "Inspired by Indian Heritage · Harvest Reserve"
          },
          {
            "type": "cta",
            "label": "Explore Our Pantry",
            "href": "/shop",
            "note": "Heirloom Recipes & Rare Harvests"
          }
        ]
      },
      {
        "id": "philosophy",
        "eyebrow": "Our Philosophy",
        "title": "More Than What’s in the Jar.",
        "blocks": [
          {
            "type": "paragraph",
            "text": "We believe the things we bring into our homes deserve a little more thought. From the ingredients we keep close to the way we share a gift, every choice can make an ordinary moment feel more considered."
          },
          {
            "type": "paragraph",
            "text": "In an era of rushed conveniences, Annaadhya pauses to venerate slow culinary practices—the gentle golden trickle of raw wild forest honey, the fragrant unspooling of Kashmiri Mongra saffron threads in warm milk, and the earthy richness of raw Mamra almonds."
          },
          {
            "type": "image",
            "src": "/images/story-heritage-kitchen.webp",
            "alt": "Sunlit Indian kitchen scene with a brass thali, earthenware and soft jali window light",
            "caption": "Honoring quiet morning rituals and generational kitchen traditions."
          },
          {
            "type": "cards",
            "cols": 2,
            "items": [
              {
                "title": "Verified",
                "text": "Every claim published with supplier documents behind it"
              },
              {
                "title": "Ritual",
                "text": "Consciously chosen for daily moments"
              }
            ]
          }
        ]
      },
      {
        "id": "collections",
        "eyebrow": "Collection Essentials",
        "title": "A Pantry Inspired by India’s Richness",
        "blocks": [
          {
            "type": "paragraph",
            "text": "Culinary staples harvested with reverence, celebrating the textures, aromas, and stories of regions steeped in harvest wisdom."
          },
          {
            "type": "cards",
            "cols": 2,
            "items": [
              {
                "title": "Wild & Floral Honey",
                "text": "Warm golden hues, natural textures, and quiet sweetness for daily morning rituals."
              },
              {
                "title": "Kashmiri Mongra Saffron",
                "text": "Deep crimson threads hand-culled for their delicate aroma and regal golden colour."
              },
              {
                "title": "Sun-Dried Nuts & Dry Fruits",
                "text": "Whole Mamra almonds, plump cashews, and rich pistachios for everyday nourishment."
              },
              {
                "title": "Bespoke Festive Hampers",
                "text": "Thoughtfully composed assortments in keepsake velvet boxes, designed for heartfelt occasions."
              }
            ]
          },
          {
            "type": "cta",
            "label": "Discover Honey",
            "href": "/category/honey"
          },
          {
            "type": "cta",
            "label": "Discover Kesar",
            "href": "/category/kesar"
          },
          {
            "type": "cta",
            "label": "Discover Dry Fruits",
            "href": "/category/dry-fruits"
          },
          {
            "type": "cta",
            "label": "Discover Hampers",
            "href": "/category/gift-boxes"
          }
        ]
      },
      {
        "id": "what-guides-us",
        "eyebrow": "Core Values",
        "title": "What Guides Us",
        "blocks": [
          {
            "type": "paragraph",
            "text": "Every product in our pantry stands upon principles that prioritize integrity, mindful savoring, and honest relationships."
          },
          {
            "type": "cards",
            "cols": 2,
            "items": [
              {
                "title": "Thoughtful Selection",
                "text": "We value choosing pantry essentials with care and consideration, never compromising on character or provenance."
              },
              {
                "title": "Everyday Rituals",
                "text": "We celebrate the small moments that make food part of how we live, pause, reconnect, and nourish our families."
              },
              {
                "title": "The Joy of Sharing",
                "text": "We believe a thoughtfully chosen gift can bridge distances and make any celebration feel deeply personal."
              },
              {
                "title": "Respect for Tradition",
                "text": "We draw inspiration from India’s timeless culinary heritage while tailoring a considered, contemporary experience."
              }
            ]
          }
        ]
      },
      {
        "id": "art-of-giving",
        "eyebrow": "The Art of Giving",
        "title": "Some Things Are Better Shared.",
        "blocks": [
          {
            "type": "paragraph",
            "text": "A thoughtfully chosen gift can turn a simple gesture into a lasting memory. Our world of pantry treasures and gift hampers is inspired by the pleasure of giving something warm, meaningful, and made to be enjoyed."
          },
          {
            "type": "paragraph",
            "text": "Each hamper is hand-assembled in keepsake velvet boxes with gold embossing, pairing golden wild honeys with Mamra almonds and Kashmiri saffron."
          },
          {
            "type": "cta",
            "label": "Explore Gift Hampers",
            "href": "/category/gift-boxes"
          },
          {
            "type": "image",
            "src": "/images/gifting-royal-hamper.webp",
            "alt": "Handcrafted royal maroon keepsake box with honey jars, a saffron tin and assorted premium nuts"
          }
        ]
      },
      {
        "id": "our-promise",
        "eyebrow": "Our Commitment",
        "title": "A More Thoughtful Way to Shop.",
        "blocks": [
          {
            "type": "paragraph",
            "text": "From discovering something special to placing an order, we want your experience with Annaadhya Products to feel clear, considered, and welcoming."
          },
          {
            "type": "cards",
            "cols": 3,
            "items": [
              {
                "title": "A Considered Selection",
                "text": "Pantry essentials chosen for their craftsmanship, regional balance, natural character, and quiet culinary distinction."
              },
              {
                "title": "A Welcoming Experience",
                "text": "Honest presentation, transparent details, and responsive care from our team — effortless exploration from our pantry to your table."
              },
              {
                "title": "Thoughtful Sharing & Gifting",
                "text": "Distinctive festive presentations, protective transit packaging, and personalized touches that turn gifts into cherished keepsakes."
              }
            ]
          }
        ]
      },
      {
        "id": "bring-it-home",
        "eyebrow": "Artisanal Pantry",
        "blocks": [
          {
            "type": "banner",
            "title": "Bring Something Thoughtful Home.",
            "text": "Explore pantry favourites and gifts chosen for the moments worth savouring."
          },
          {
            "type": "cta",
            "label": "Explore Our Collection",
            "href": "/shop"
          },
          {
            "type": "cta",
            "label": "Get in Touch",
            "href": "/contact"
          }
        ]
      }
    ]
  },
  "seo": {
    "description": "The story behind Annaadhya Products — a thoughtful Indian pantry of honey, Kashmiri kesar, dry fruits and festive hampers, curated for everyday rituals and meaningful gifting."
  }
};

/* ================================= faq ================================= */

const FAQ_PAGE: BuiltinPageDefault = {
  "slug": "faq",
  "title": "FAQ",
  "pageType": "faq",
  "content": {
    "kind": "faq",
    "intro": "From choosing your pantry favourites to tracking your order, find clear, thoughtful answers to the questions our customers ask most.",
    "entries": [
      {
        "category": "orders",
        "question": "How can I place an order?",
        "answer": "Browse [the shop](/shop), pick a product and the pack size you want, then add it to your bag and check out. Totals are calculated on our servers — the price you see at checkout is the price you pay — and the moment your order is confirmed you'll have an order number and the full details saved under [Account → Orders](/account/orders)."
      },
      {
        "category": "orders",
        "question": "Where can I find my order details?",
        "answer": "Every order lives under [Account → Orders](/account/orders): status, items, totals and — once it's shipped — the courier's tracking link, kept current as the parcel moves. If you checked out as a guest, your confirmation page holds the order details; if you've lost it, [contact us](/contact) with your order number and we'll help."
      },
      {
        "category": "orders",
        "question": "Can I change or cancel an order after placing it?",
        "answer": "No — an order, once placed, cannot be cancelled or changed: payment confirmation sends it straight into packing. Please double-check your bag and delivery address before paying. If a payment didn't go through, no order exists and nothing is charged — simply order again. In the rare event we can't fulfil an order because of a stock or pricing mistake on our side, we cancel it ourselves and refund you in full within 7 days."
      },
      {
        "category": "orders",
        "question": "I haven't received an order confirmation. What should I do?",
        "answer": "You don't have to wait on an email: your order number, status and items are recorded under [Account → Orders](/account/orders) the moment checkout completes. If the order isn't showing there at all — or you ordered as a guest and lost the confirmation page — [contact us](/contact) with the payment reference and we'll track it down."
      },
      {
        "category": "shipping",
        "question": "Where can I find information about shipping and delivery?",
        "answer": "Our [shipping & delivery policy](/policies/shipping) has the full detail. In short: we deliver across India, orders are prepared for dispatch within 2–3 working days of payment confirmation, and delivery anywhere in India takes up to 7 days from payment confirmation. Any shipping charge — or the free-shipping threshold — is shown at checkout before you pay, and if a pincode isn't serviceable, checkout tells you before payment."
      },
      {
        "category": "shipping",
        "question": "How can I track my order?",
        "answer": "Once your order is shipped, the courier's tracking link and the current status appear on the order under [Account → Orders](/account/orders). That page is always the fastest place to check where your parcel is. If tracking hasn't appeared within the 2–3 working day dispatch window, [contact us](/contact) with your order number."
      },
      {
        "category": "shipping",
        "question": "What should I do if my delivery is delayed?",
        "answer": "Delivery estimates are planning figures, not guarantees — weather, holiday backlogs and remote-pincode routing can add delays outside our control. Start with the tracking link on your order under [Account → Orders](/account/orders). If the parcel looks stuck or is well past the estimated window, [contact us](/contact) with your order number and we'll follow it up with the courier."
      },
      {
        "category": "shipping",
        "question": "What should I do if my package arrives damaged?",
        "answer": "We pack to withstand normal transit, but if a parcel arrives damaged, contact us within 48 hours of delivery with your order number and photographs of the outer carton and the damaged items. Approved cases are put right in full — including shipping — under our [returns & refunds policy](/policies/returns)."
      },
      {
        "category": "payments",
        "question": "How can I pay for my order?",
        "answer": "Checkout offers online payment through Razorpay, our secure payment gateway — UPI, cards, net banking and wallets — and Cash on Delivery where it's enabled. Card details are handled entirely by the gateway — we never see or store them. If a payment doesn't go through, no order is created and nothing is charged."
      },
      {
        "category": "payments",
        "question": "What should I do if my payment fails?",
        "answer": "If an authorisation fails, your items stay in your bag. Check with your bank app, then retry or pick a different payment method — and avoid repeat attempts if your bank shows the money leaving, so you don't get charged twice. Still stuck after a couple of tries? [Contact us](/contact) with what you're seeing and we'll help you sort it out."
      },
      {
        "category": "payments",
        "question": "My payment was deducted, but my order status is unclear. What should I do?",
        "answer": "Don't place a duplicate order yet. Note the transaction reference from your bank or UPI app (the UTR or reference number), then [contact us](/contact) with it and the amount — we'll check it against our payment records and confirm your order status. We reply within one working day, Monday to Saturday."
      },
      {
        "category": "products",
        "question": "What kinds of products does Annaadhya Products offer?",
        "answer": "Our pantry is built around [honey](/category/honey), [dry fruits](/category/dry-fruits) and [kesar (saffron)](/category/kesar), with a growing [gift hampers](/category/gift-boxes) line for festivals and gifting. Every product page states its pack sizes, price and an honest description of the batch on sale — including what's verified and what's still pending verification."
      },
      {
        "category": "products",
        "question": "How can I learn more about a product?",
        "answer": "Each [product page](/shop) says exactly what is known about the batch being sold — and what is still pending. We don't use words like 'pure' or 'organic' as marketing labels: when a batch has test documentation, the page states what was tested and by whom. If something isn't clear, choose Product Question in our [contact form](/contact) and we'll follow up."
      },
      {
        "category": "products",
        "question": "How can I check product availability?",
        "answer": "Stock is shown plainly on each product page — variants are marked in stock or out of stock, low batches are flagged, and sold-out sizes can't be added to the bag. There are no artificial countdowns or scarcity theatre; what the [shop](/shop) shows is what's genuinely on sale."
      },
      {
        "category": "products",
        "question": "Where can I find product-specific certifications?",
        "answer": "We publish quality information on the product page itself — what has been tested, by whom, and what documentation is still pending — and we don't claim certifications we can't show. Licence and certification details are being finalised with the business and will be published as they're confirmed. Questions about a specific batch? Choose Product Question in the [contact form](/contact)."
      },
      {
        "category": "returns",
        "question": "What is the return policy?",
        "answer": "We keep it honest: once a product is delivered, the sale is final — no returns, exchanges or replacements. The exceptions are genuine cases: a jar that arrives broken, transit damage, or a product that isn't what you ordered. Claim within 48 hours of delivery with your order number and photographs; approved claims are refunded in full, including shipping, within 7 days. The complete wording is in our [returns & refunds policy](/policies/returns)."
      },
      {
        "category": "returns",
        "question": "How can I ask about a refund?",
        "answer": "Refunds apply to approved genuine cases — a broken jar, transit damage or a wrong item — and are returned in full, including shipping, within 7 days of approval, to the original payment method (COD refunds, where enabled, go by bank transfer). To raise or ask about a refund, [contact us](/contact) with your order number and photographs of what arrived — we'll review it against the [returns policy](/policies/returns) and reply within one working day, Monday to Saturday."
      },
      {
        "category": "returns",
        "question": "What should I do if I receive the wrong item?",
        "answer": "We're sorry when that happens. Contact us within 48 hours of delivery with your order number and a photo of what arrived; wrong items fall under approved returns, so they're refunded fully including shipping under our [returns & refunds policy](/policies/returns)."
      },
      {
        "category": "gifts",
        "question": "Can I explore gift hampers?",
        "answer": "Yes — our [Gift Hampers](/category/gift-boxes) collection brings together our honeys, saffron and dry fruits in keepsake packaging for festivals, weddings and heartfelt moments. Exact contents and box formats are finalised with our gifting team, so for custom orders, [enquire about gifting](/contact?enquiry=Gifting%20or%20Business%20Enquiry) with the occasion, budget and quantity."
      },
      {
        "category": "gifts",
        "question": "How can I ask about gifting or bulk enquiries?",
        "answer": "Choose Gifting or Business Enquiry in our [contact form](/contact?enquiry=Gifting%20or%20Business%20Enquiry) and tell us the occasion, the budget per gift and the quantity — we respond with what we can genuinely offer, within one working day, Monday to Saturday."
      },
      {
        "category": "account",
        "question": "Do I need an account to shop?",
        "answer": "Yes — checkout requires a free account, because your order history, courier tracking and after-sale support all hang off it. Signing up takes seconds: continue with Google, or register with an email and password on the [sign-in page](/account/login). Your address book and orders then live in one place under [Account](/account), which makes reordering and support quicker."
      },
      {
        "category": "account",
        "question": "How can I access my account?",
        "answer": "Use the person icon in the header or go straight to the [sign-in page](/account/login). You can continue with Google, or sign in with the email address and password you registered — sign-in is handled by Google Firebase Authentication and we never store passwords."
      },
      {
        "category": "account",
        "question": "I'm having trouble signing in. What should I do?",
        "answer": "Double-check the email address you registered with first. If you use Continue with Google, make sure your browser isn't blocking pop-ups — the Google sign-in window opens in one. Still locked out? [Contact us](/contact) with the email you're trying and we'll help you get back in."
      }
    ]
  },
  "seo": {
    "description": "Honest answers about ordering, shipping, payments, products, returns and gifting at Annaadhya Products — matching our published policies."
  }
};

/* ======================== policies (mechanical) ======================== */

const POLICY_PAGES: BuiltinPageDefault[] = [
  {
    "slug": "shipping",
    "title": "Shipping & Dispatch Policy",
    "pageType": "document",
    "content": {
      "kind": "document",
      "lede": "How your order moves from our packing table in Meerut, Uttar Pradesh to your doorstep — prepared within 2–3 working days, delivered anywhere in India in up to 7 days, with tracking you can actually open.",
      "sections": [
        {
          "id": "overview",
          "eyebrow": "01 • Charter",
          "title": "Dispatch Overview",
          "toc": "1. Dispatch Overview",
          "blocks": [
            {
              "type": "paragraph",
              "text": "We ship across India — and only India. Every order is prepared after your payment is confirmed, parcels leave us within **2–3 working days**, and delivery anywhere in the country takes **up to 7 days**. One window, published openly rather than promised secretly."
            },
            {
              "type": "paragraph",
              "text": "Because these are natural pantry goods, we pack to withstand normal transit conditions. This policy explains how orders move from confirmation to your doorstep, what the delivery window means, and what to do if something goes wrong."
            },
            {
              "type": "cards",
              "cols": 3,
              "items": [
                {
                  "icon": "clock",
                  "title": "Delivered in Up to 7 Days",
                  "text": "Delivery anywhere in India takes up to 7 days from payment confirmation."
                },
                {
                  "icon": "package",
                  "title": "Protective Packing",
                  "text": "Parcels are packed to withstand normal transit conditions."
                },
                {
                  "icon": "mapPin",
                  "title": "Pre-Payment Checks",
                  "text": "If a pincode cannot be served, checkout tells you before you pay."
                }
              ]
            }
          ]
        },
        {
          "id": "order-processing",
          "eyebrow": "02 • Preparation",
          "title": "Order Processing & Packing",
          "toc": "2. Order Processing & Packing",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Here is what happens between the moment you pay and the moment your parcel is handed to a courier partner:"
            },
            {
              "type": "list",
              "items": [
                {
                  "title": "Payment Confirmation:",
                  "text": "an order is accepted when we confirm it after successful payment verification. Until then nothing is packed or charged for dispatch."
                },
                {
                  "title": "Preparation & Dispatch:",
                  "text": "orders are prepared and handed to our courier partner within **2–3 working days** of payment confirmation."
                },
                {
                  "title": "Review Before You Pay:",
                  "text": "orders cannot be cancelled once placed — payment confirmation sends your parcel straight into preparation — so please double-check your bag and delivery address before paying."
                }
              ],
              "icon": "check"
            },
            {
              "type": "note",
              "title": "Natural batch variation:",
              "text": "our products are natural and vary from batch to batch in colour, texture and aroma. Product pages state what is verified and what is pending verification — packing never changes what is inside the jar."
            }
          ]
        },
        {
          "id": "shipping-delivery-info",
          "eyebrow": "03 • Logistics & Transit",
          "title": "Shipping & Delivery Timelines",
          "toc": "3. Shipping Timelines & Pan-India",
          "blocks": [
            {
              "type": "paragraph",
              "text": "One window governs every order: **up to 7 days from payment confirmation, anywhere in India**. Here is how that window is spent:"
            },
            {
              "type": "table",
              "head": [
                "Stage",
                "Window"
              ],
              "rows": [
                [
                  "Dispatch preparation",
                  "2–3 working days from payment confirmation"
                ],
                [
                  "Delivery, anywhere in India",
                  "within up to 7 days of payment confirmation"
                ]
              ],
              "footnote": "*The 7-day window starts when your payment is confirmed, not when you begin checkout. Remote pincodes can occasionally take the full window — if a parcel looks stuck, contact us and we will follow it up with the courier partner."
            }
          ]
        },
        {
          "id": "shipping-charges",
          "eyebrow": "04 • Tariffs & Complimentary Tier",
          "title": "Shipping Charges & Complimentary Tier",
          "toc": "4. Rates & Complimentary Tier",
          "blocks": [
            {
              "type": "paragraph",
              "text": "We believe in honest, upfront pricing with no surprise fees at checkout — and nothing extra to pay on delivery. The figures below are read **live from the store's settings** — the same values that power the cart progress card and checkout, so this page can never drift from what you actually pay."
            },
            {
              "type": "shippingTiers"
            }
          ]
        },
        {
          "id": "shipment-tracking",
          "eyebrow": "05 • Transparency",
          "title": "Shipment Tracking & Notifications",
          "toc": "5. Tracking & Notifications",
          "blocks": [
            {
              "type": "paragraph",
              "text": "We do not run automated SMS or email dispatch alerts — so we will not pretend you will get one. What you get instead is a tracking reference that lives on your order, where it can always be found:"
            },
            {
              "type": "cards",
              "cols": 2,
              "items": [
                {
                  "icon": "circleCheck",
                  "title": "Tracking on Your Order Page",
                  "text": "Once a shipment is booked, its courier reference (AWB) is recorded on your order in Your Account, with a Track Shipment button that opens the courier's public tracking page."
                },
                {
                  "icon": "refresh",
                  "title": "Corrections Stay Current",
                  "text": "If the courier reference is ever corrected or added late, the tracking link on your order page always opens the latest one — no stale numbers."
                }
              ]
            },
            {
              "type": "paragraph",
              "text": "You can also paste the AWB number directly into the carrier's own tracking site — the link on your order page goes to exactly that public page."
            }
          ]
        },
        {
          "id": "delivery-issues",
          "eyebrow": "06 • Address & Coverage",
          "title": "Delivery Issues & Non-Serviceable PIN Codes",
          "toc": "6. Remote & Non-Serviceable Hubs",
          "blocks": [
            {
              "type": "paragraph",
              "text": "We endeavour to deliver across India, but occasional local courier conditions mean some remote pincodes may not be serviceable. A few practical habits prevent most delivery issues:"
            },
            {
              "type": "list",
              "items": [
                {
                  "title": "PIN Code Pre-Check:",
                  "text": "enter your accurate 6-digit PIN code at checkout — if it cannot be served, checkout tells you before payment."
                },
                {
                  "title": "Address Accuracy:",
                  "text": "double-check the full delivery address and an active phone number before paying; couriers use them to reach you."
                },
                {
                  "title": "Parcels Not Arriving:",
                  "text": "if your parcel has not arrived within the estimated window, contact us with your order number and we will check with the courier partner."
                }
              ],
              "icon": "plain"
            }
          ]
        },
        {
          "id": "damaged-deliveries",
          "eyebrow": "07 • Transit Guarantee",
          "title": "Incorrect or Damaged Deliveries",
          "toc": "7. Transit Damages (48-Hr Protocol)",
          "blocks": [
            {
              "type": "paragraph",
              "text": "We honour the sanctity of food. Parcels are packed to withstand normal transit conditions, but rough handling can occasionally occur — a broken jar, a leaking seal, or simply not the item you ordered. If your parcel arrives damaged or wrong, here is the path we publish:"
            },
            {
              "type": "steps",
              "title": "The 48-Hour Notification Protocol",
              "intro": "If your parcel arrives broken, damaged or incorrect, contact us **within 48 hours of delivery** — this is the window our returns policy commits to:",
              "items": [
                {
                  "label": "Step 01 • Document",
                  "text": "Capture clear photographs of the outer carton, the shipping label, and the damaged item."
                },
                {
                  "label": "Step 02 • Transmit",
                  "text": "Send them with your order number through our contact page — every enquiry is recorded and reviewed."
                },
                {
                  "label": "Step 03 • Resolution",
                  "text": "Approved cases are refunded in full, including shipping — and the payment is returned within 7 days through the original payment provider."
                }
              ]
            },
            {
              "type": "paragraph",
              "text": "Kindly keep the original container and shipping box until our team confirms the case is closed."
            }
          ]
        },
        {
          "id": "contact-support",
          "eyebrow": "08 • Direct Touchpoint",
          "title": "Contact and Support",
          "toc": "8. Support & Estate Concierge",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Have a special request, a gifting inquiry, a bulk dispatch schedule, or a question about an order in transit? Our team is one message away:"
            },
            {
              "type": "cta",
              "label": "Contact our support team",
              "href": "/contact",
              "note": "Every enquiry is recorded, and we reply within one working day, Monday to Saturday. Shipping questions arrive pre-tagged so they reach the right desk first."
            }
          ]
        }
      ]
    },
    "seo": {
      "description": "How Annaadhya orders are prepared for dispatch, our up-to-7-day delivery promise across India, what shipping costs, and where to get help with a shipment."
    }
  },
  {
    "slug": "returns",
    "title": "Returns & Refunds Policy",
    "pageType": "document",
    "content": {
      "kind": "document",
      "lede": "Our returns rule is simple and honest: we do not accept returns once a product is sold. The only exceptions are genuine problems — a broken jar, transit damage, or a product that is not what you ordered — and for those, we make it right.",
      "sections": [
        {
          "id": "overview",
          "eyebrow": "01 • Charter",
          "title": "Final Sale, With Honest Exceptions",
          "toc": "1. Final Sale & Exceptions",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Every jar, pouch and hamper we sell is food. Once an order is delivered, the sale is **final** — we do not accept returns, exchanges or replacements as a general rule. We say this plainly rather than hiding it in a footnote."
            },
            {
              "type": "paragraph",
              "text": "The exceptions are for genuine problems, not preferences: if a jar arrives broken, a parcel arrives damaged, or the product is not what you ordered, we make it right — fully, and within clear timelines."
            },
            {
              "type": "cards",
              "cols": 3,
              "items": [
                {
                  "icon": "xCircle",
                  "title": "Final Sale",
                  "text": "Once delivered, orders cannot be returned, exchanged or replaced."
                },
                {
                  "icon": "circleCheck",
                  "title": "Genuine Exceptions",
                  "text": "Broken jars, transit damage and wrong items — claimed within 48 hours of delivery."
                },
                {
                  "icon": "wallet",
                  "title": "Refund in 7 Days",
                  "text": "Approved claims are refunded in full, including shipping, within 7 days."
                }
              ]
            }
          ]
        },
        {
          "id": "return-eligibility",
          "eyebrow": "02 • Standards",
          "title": "What Counts as a Genuine Case",
          "toc": "2. Genuine Cases",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Because these are food products, our exceptions are built around food safety — and around what we can honestly verify:"
            },
            {
              "type": "list",
              "items": [
                {
                  "title": "Broken or damaged in transit:",
                  "text": "a jar cracked or shattered, a seal leaking, contents spilled — photograph it and claim within 48 hours of delivery."
                },
                {
                  "title": "Wrong or changed product:",
                  "text": "you received an item different from the one you ordered — claim within 48 hours of delivery with a photograph."
                },
                {
                  "title": "Everything else is final:",
                  "text": "change of mind, taste preference, a duplicate order or a change of plans — no returns, exchanges or replacements."
                }
              ],
              "icon": "check"
            },
            {
              "type": "note",
              "title": "Why no change-of-mind returns:",
              "text": "once food has left our custody we cannot verify how it was stored or handled, and it cannot responsibly re-enter our stock. The rule protects every customer who receives a parcel after yours."
            }
          ]
        },
        {
          "id": "damaged-items",
          "eyebrow": "03 • Resolution",
          "title": "Damaged, Broken, or Incorrect Items",
          "toc": "3. Damaged or Incorrect Items",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Our goods travel in protective transit packaging, but couriers are not gentle everywhere. If something reaches you broken, leaking or simply not what you ordered:"
            },
            {
              "type": "list",
              "items": [
                {
                  "title": "Photographs:",
                  "text": "capture clear photographs of the outer carton and the affected items — these carry your claim."
                },
                {
                  "title": "48-hour window:",
                  "text": "contact us within 48 hours of marked delivery with your order number and the photographs."
                }
              ],
              "icon": "check"
            },
            {
              "type": "note",
              "text": "Please keep the original container, seals and shipping box until we confirm the case is closed — they are part of the record."
            }
          ]
        },
        {
          "id": "resolution-request",
          "eyebrow": "04 • Procedure",
          "title": "How to Submit a Resolution Request",
          "toc": "4. Submitting a Request",
          "blocks": [
            {
              "type": "paragraph",
              "text": "To ensure timely review by our team, please complete these four straightforward steps within 48 hours of marked delivery:"
            },
            {
              "type": "steps",
              "title": "The Resolution Sequence",
              "intro": "Four steps, in this order:",
              "items": [
                {
                  "label": "Step 01 • Document",
                  "text": "Capture 2–3 clear photographs: outer carton, shipping label, and the item as it arrived."
                },
                {
                  "label": "Step 02 • Locate",
                  "text": "Find your order number in Your Account → Orders — every order carries its own reference."
                },
                {
                  "label": "Step 03 • Contact",
                  "text": "Send everything through our contact page with the 'Return or Refund' enquiry type — it arrives pre-tagged for the right desk."
                },
                {
                  "label": "Step 04 • Review",
                  "text": "We review the claim against the published policy and confirm the outcome. A submitted request is a claim under review, not an automatic approval — we will not pretend otherwise."
                }
              ]
            }
          ]
        },
        {
          "id": "refund-timelines",
          "eyebrow": "05 • Timelines",
          "title": "Refund Timelines",
          "toc": "5. Refund Timelines",
          "blocks": [
            {
              "type": "paragraph",
              "text": "When a genuine case is approved, your payment is returned — the full amount, including shipping — **within 7 days of approval**. Refunds are recorded through the original payment provider:"
            },
            {
              "type": "table",
              "head": [
                "How you paid",
                "Where the refund goes",
                "Window"
              ],
              "rows": [
                [
                  "Prepaid (payment gateway)",
                  "Original payment method",
                  "Within 7 days of approval"
                ],
                [
                  "Cash on delivery (when enabled)",
                  "Bank transfer to the account you nominate",
                  "Within 7 days of approval"
                ]
              ],
              "footnote": "*The 7-day window is our commitment once a claim is approved; your bank can take a further day or two to post the credit on a statement."
            }
          ]
        },
        {
          "id": "cancellation",
          "eyebrow": "06 • Cancellation",
          "title": "No Order Cancellations",
          "toc": "6. No Cancellations",
          "blocks": [
            {
              "type": "paragraph",
              "text": "An order, once placed, **cannot be cancelled** — payment confirmation sends it straight into preparation for dispatch. We pack food-grade parcels quickly, so please review your bag and delivery address carefully before paying."
            },
            {
              "type": "list",
              "items": [
                {
                  "title": "Payment didn't go through?",
                  "text": "then no order exists and nothing was charged — simply place the order again when you're ready."
                },
                {
                  "title": "We made an error:",
                  "text": "in the rare case of a stock or pricing mistake on our side, we cancel the order ourselves and refund you in full within 7 days."
                },
                {
                  "title": "Something wrong on arrival:",
                  "text": "the 48-hour genuine-case path above is your remedy — it exists precisely because cancellations do not."
                }
              ],
              "icon": "check"
            }
          ]
        },
        {
          "id": "special-conditions",
          "eyebrow": "07 • Nuances",
          "title": "Items with Special Conditions & Gifting",
          "toc": "7. Special Cases & Gifting",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Certain presents and seasonal harvests carry their own considerations, stated here rather than discovered at checkout:"
            },
            {
              "type": "cards",
              "cols": 2,
              "items": [
                {
                  "icon": "gift",
                  "title": "Gift Orders",
                  "text": "Our curated gift collection is in preparation. Gifting enquiries — including business gifting — are handled through the contact page with the gifting enquiry type."
                },
                {
                  "icon": "sun",
                  "title": "Seasonal Batches",
                  "text": "Natural products vary from batch to batch in colour, texture and aroma; product pages state what is verified and what is pending verification."
                }
              ]
            }
          ]
        },
        {
          "id": "support-escalation",
          "eyebrow": "08 • Direct Touchpoint",
          "title": "Direct Support",
          "toc": "8. Direct Support",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Should a resolution need a human conversation, start with the contact page — there is no hidden escalation maze to navigate:"
            },
            {
              "type": "cta",
              "label": "Contact our support team",
              "href": "/contact",
              "note": "Every enquiry is recorded, and we reply within one working day, Monday to Saturday. Return and refund questions arrive pre-tagged so nothing gets lost in a shared inbox."
            }
          ]
        }
      ]
    },
    "seo": {
      "description": "Sales are final once delivered — no returns, exchanges or replacements — except genuine cases like a broken jar or a wrong item, claimed within 48 hours and refunded within 7 days."
    }
  },
  {
    "slug": "privacy",
    "title": "Privacy Policy",
    "pageType": "document",
    "content": {
      "kind": "document",
      "lede": "This policy explains what information the Annaadhya storefront handles when you shop with us, why it is needed, which services process it, and the choices you have.",
      "sections": [
        {
          "id": "respect",
          "eyebrow": "01 • Charter",
          "title": "Respect for Person, Disclosure and Data Integrity",
          "toc": "1. Respect & Data Integrity",
          "blocks": [
            {
              "type": "paragraph",
              "text": "We collect the minimum needed to run an honest shop: **your name, contact details, delivery addresses and order history** — only what is needed to fulfil your orders and support you."
            },
            {
              "type": "paragraph",
              "text": "We handle personal data under the principles of India's **Digital Personal Data Protection Act, 2023**: collected for a clear purpose, used only for that purpose, kept secure, and deleted when it is no longer needed."
            },
            {
              "type": "paragraph",
              "text": "The Annaadhya Products website is **owned and operated by Gourav Singhal** (business owner, Meerut, Uttar Pradesh, India), who is responsible for the personal data collected through it. Business, billing and privacy correspondence reaches the owner directly at **gouravji059@gmail.com** or on **+91 9045079963**."
            }
          ]
        },
        {
          "id": "information-collected",
          "eyebrow": "02 • Sources & Data Types",
          "title": "Information We Collect",
          "toc": "2. Information We Collect",
          "blocks": [
            {
              "type": "cards",
              "cols": 2,
              "items": [
                {
                  "icon": "idCard",
                  "title": "Identity & Delivery Data",
                  "text": "Your name, contact details and delivery addresses — entered by you, used to fulfil your orders."
                },
                {
                  "icon": "wallet",
                  "title": "Order History",
                  "text": "What you bought, when, and how it was paid — kept for support and statutory accounting."
                }
              ]
            },
            {
              "type": "list",
              "items": [
                {
                  "title": "Support conversations:",
                  "text": "messages you send through the contact form are kept so we can answer you and keep a record of what was promised."
                },
                {
                  "title": "Newsletter:",
                  "text": "if you opt in, your email address is kept for occasional product news — and nothing else."
                }
              ],
              "icon": "plain"
            },
            {
              "type": "note",
              "text": "We never store passwords. Sign-in is handled by Google Firebase Authentication — when you sign in with Google or by email, we receive your verified identifier and basic profile."
            }
          ]
        },
        {
          "id": "how-used",
          "eyebrow": "03 • Purpose Limitation",
          "title": "How Information Is Used",
          "toc": "3. How Information Is Used",
          "blocks": [
            {
              "type": "list",
              "items": [
                {
                  "title": "Orders:",
                  "text": "to process orders, arrange delivery and provide support."
                },
                {
                  "title": "Trust & safety:",
                  "text": "to prevent fraud and keep accounts secure."
                },
                {
                  "title": "Gift orders:",
                  "text": "if you send a gift, the recipient's name, address and phone number are used only to deliver it — nothing more."
                },
                {
                  "title": "Occasional product news:",
                  "text": "only with your explicit opt-in — and you can opt out anytime from your account."
                }
              ],
              "icon": "check"
            },
            {
              "type": "paragraph",
              "text": "Nothing on this list is a hidden purpose. If a future feature needs data differently, this page is where the change gets recorded first."
            }
          ]
        },
        {
          "id": "disclosures",
          "eyebrow": "04 • Transfers",
          "title": "Disclosures and Transfers",
          "toc": "4. Disclosures & Transfers",
          "blocks": [
            {
              "type": "paragraph",
              "text": "We share data only with the services that make the shop work: **Razorpay** (to process payments), **Google Firebase** (accounts and business records), **our courier partners** (to deliver, booked through Shiprocket), and our **hosting providers**."
            },
            {
              "type": "paragraph",
              "text": "That is the entire list. No data brokers, no advertising exchanges."
            }
          ]
        },
        {
          "id": "accounts-auth",
          "eyebrow": "05 • Authentication",
          "title": "Accounts and Authentication",
          "toc": "5. Accounts & Authentication",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Sign-in runs on **Google Firebase Authentication** with two methods only: Google sign-in and email-password. There is deliberately no phone-number registration and no OTP flow — fewer identifiers collected, fewer to protect."
            },
            {
              "type": "paragraph",
              "text": "Session handling is delegated to Firebase; our own servers never see or store your password."
            }
          ]
        },
        {
          "id": "cookies",
          "eyebrow": "06 • Browser Storage",
          "title": "Cookies and Similar Technologies",
          "toc": "6. Cookies & Browser Storage",
          "blocks": [
            {
              "type": "paragraph",
              "text": "We keep this section short because our usage is short. The storefront uses only the browser storage it needs to function:"
            },
            {
              "type": "list",
              "items": [
                {
                  "title": "Your cart and wishlist:",
                  "text": "stored locally in your own browser — they are not uploaded anywhere until you sign in and place an order."
                },
                {
                  "title": "Your sign-in session:",
                  "text": "handled by Firebase Authentication."
                }
              ],
              "icon": "plain"
            },
            {
              "type": "note",
              "text": "We do not run advertising trackers or third-party analytics on this site. If that ever changes, this section will describe it before it happens."
            }
          ]
        },
        {
          "id": "third-party-services",
          "eyebrow": "07 • Processors",
          "title": "Third-Party Services",
          "toc": "7. Third-Party Services",
          "blocks": [
            {
              "type": "cards",
              "cols": 3,
              "items": [
                {
                  "icon": "shield",
                  "title": "Google Firebase",
                  "text": "Authentication and data storage for business records."
                },
                {
                  "icon": "wallet",
                  "title": "Razorpay",
                  "text": "Processes payments and holds your card, UPI or bank details — we never see them."
                },
                {
                  "icon": "truck",
                  "title": "Courier Partners",
                  "text": "Receive the delivery details needed to bring a parcel to your door; shipments are booked through Shiprocket."
                }
              ]
            }
          ]
        },
        {
          "id": "non-sale",
          "eyebrow": "08 • Pledge",
          "title": "Our Strict Non-Sale of Person Data Pledge",
          "toc": "8. Non-Sale Pledge",
          "blocks": [
            {
              "type": "banner",
              "title": "We do not sell your personal data. Ever.",
              "text": "Not to advertisers, not to data brokers, not to 'partners'. The services listed above receive only what their job requires — nobody receives you."
            }
          ]
        },
        {
          "id": "data-security",
          "eyebrow": "09 • Safeguards",
          "title": "Data Security",
          "toc": "9. Data Security",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Business records are stored in **Google Cloud Firestore**. Access to order records is limited to the team that fulfils your orders and supports you."
            },
            {
              "type": "paragraph",
              "text": "We describe our practices plainly instead of making security certifications we have not earned."
            }
          ]
        },
        {
          "id": "retention",
          "eyebrow": "10 • Retention",
          "title": "Data Retention Schedules",
          "toc": "10. Retention Schedules",
          "blocks": [
            {
              "type": "paragraph",
              "text": "We keep order records for statutory accounting periods — businesses in India must, and pretending otherwise would be false comfort."
            },
            {
              "type": "paragraph",
              "text": "Your profile and non-transactional data are different: you may request deletion of those from your account page, subject to identity verification."
            }
          ]
        },
        {
          "id": "your-choices",
          "eyebrow": "11 • Your Rights",
          "title": "Your Choices and Legal Requests",
          "toc": "11. Your Choices",
          "blocks": [
            {
              "type": "cards",
              "cols": 3,
              "items": [
                {
                  "icon": "pen",
                  "title": "Access & Correction",
                  "text": "Your profile and address book are editable from your account page at any time."
                },
                {
                  "icon": "mail",
                  "title": "Deletion Requests",
                  "text": "Request deletion of your profile and non-transactional data via the contact page, subject to identity verification."
                },
                {
                  "icon": "circleAlert",
                  "title": "Marketing Opt-Out",
                  "text": "Opt out of occasional product news anytime from your account."
                }
              ]
            }
          ]
        },
        {
          "id": "childrens-privacy",
          "eyebrow": "12 • Minors",
          "title": "Children's Privacy",
          "toc": "12. Children's Privacy",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Placing an order requires you to be at least **18 years old**. If you believe a child has provided us personal data, contact us and we will delete it."
            }
          ]
        },
        {
          "id": "policy-updates",
          "eyebrow": "13 • Change Control",
          "title": "Policy Updates",
          "toc": "13. Policy Updates",
          "blocks": [
            {
              "type": "paragraph",
              "text": "If this policy changes in a way that matters, this page is where the change is recorded — and the review date at the top says when it last did."
            }
          ]
        },
        {
          "id": "contact-privacy",
          "eyebrow": "14 • Direct Touchpoint",
          "title": "Contact & Privacy Requests",
          "toc": "14. Contact & Requests",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Use the message form on our contact page for any privacy request — every enquiry is recorded and reviewed. Written requests can also be emailed to the business owner, **Gourav Singhal**, at **gouravji059@gmail.com**, or phoned through on **+91 9045079963**."
            },
            {
              "type": "cta",
              "label": "Contact our support team",
              "href": "/contact",
              "note": "Privacy requests are ordinary enquiries here: recorded, reviewed, and answered within one working day, Monday to Saturday."
            }
          ]
        }
      ]
    },
    "seo": {
      "description": "What Annaadhya collects, how orders and support use it, which services process it — Razorpay, Google Firebase, our courier partners — and the choices you have over your data."
    }
  },
  {
    "slug": "terms",
    "title": "Terms & Conditions",
    "pageType": "document",
    "content": {
      "kind": "document",
      "lede": "These terms govern your use of the Annaadhya Products website and the orders you place through it.",
      "sections": [
        {
          "id": "acceptance",
          "eyebrow": "01 • Charter",
          "title": "Conclusion and Acceptance",
          "toc": "1. Conclusion & Acceptance",
          "blocks": [
            {
              "type": "paragraph",
              "text": "These terms govern your use of the Annaadhya Products website. By placing an order you confirm you are **at least 18 years old** and providing accurate information."
            },
            {
              "type": "paragraph",
              "text": "These terms, our Privacy Policy, our Shipping & Dispatch Policy and our Returns & Refunds Policy together form the rules of shopping with Annaadhya. Where the policies overlap, the more specific document governs its own subject."
            }
          ]
        },
        {
          "id": "business-entity",
          "eyebrow": "02 • The Business",
          "title": "Business Identity & Ownership",
          "toc": "2. Business Identity & Ownership",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Annaadhya Products (\"Annaadhya\", \"we\", \"us\" or \"our\") is the brand under which this website trades. The business is **owned and operated by Gourav Singhal**, an individual proprietor based in **Meerut, Uttar Pradesh, India**."
            },
            {
              "type": "paragraph",
              "text": "The legal name of the business owner is **Gourav Singhal**. Payments for orders placed on this website are collected into the business owner's bank account, and every order, invoice and payment record is maintained under the same ownership."
            },
            {
              "type": "paragraph",
              "text": "The legal contact address on record for business, billing, payment and payment-gateway correspondence is **gouravji059@gmail.com**, and the owner's phone number on record is **+91 9045079963**."
            }
          ]
        },
        {
          "id": "website-use",
          "eyebrow": "03 • Conduct",
          "title": "Website Use & Account Responsibility",
          "toc": "3. Website Use & Accounts",
          "blocks": [
            {
              "type": "list",
              "items": [
                {
                  "title": "Accurate details:",
                  "text": "keep your profile, addresses and contact details current — they are what couriers and support rely on."
                },
                {
                  "title": "Your account:",
                  "text": "sign-in runs through Google or email; keep your own credentials safe, since actions on your account are taken as you."
                },
                {
                  "title": "Fair use:",
                  "text": "use the storefront for ordinary shopping, not for interference, scraping at scale, or abuse of support workflows."
                }
              ],
              "icon": "check"
            }
          ]
        },
        {
          "id": "artisanal-nature",
          "eyebrow": "04 • Product Truth",
          "title": "Artisanal Nature & Natural Variations",
          "toc": "4. Natural Variations",
          "blocks": [
            {
              "type": "paragraph",
              "text": "We sell **honey, dry fruits and saffron** through our website. Product pages describe each item's pack sizes and price."
            },
            {
              "type": "cards",
              "cols": 2,
              "items": [
                {
                  "icon": "droplet",
                  "title": "Wild Forest Honey",
                  "text": "Raw and batch-varying — colour, texture and aroma change harvest to harvest; crystallisation in cold weather is natural."
                },
                {
                  "icon": "flower",
                  "title": "Kashmiri Mongra Saffron",
                  "text": "GI-tagged threads whose potency and hue vary by season; product pages state what is verified."
                }
              ]
            },
            {
              "type": "paragraph",
              "text": "Natural products vary batch to batch. Product pages state what is verified and what is pending verification — read them before ordering."
            },
            {
              "type": "note",
              "title": "Honey safety:",
              "text": "raw honey is a natural food, but it should not be fed to infants under 12 months of age. Store it cool and dry; natural crystallisation is not spoilage."
            }
          ]
        },
        {
          "id": "stock-availability",
          "eyebrow": "05 • Inventory",
          "title": "Product Information & Stock Availability",
          "toc": "5. Product Information & Stock",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Product pages show honest stock states — **in stock, low stock, or out of stock** — computed from real inventory. We do not manufacture scarcity theatre, and we do not take payment for items we cannot ship."
            }
          ]
        },
        {
          "id": "orders",
          "eyebrow": "06 • Formation",
          "title": "Orders & Acceptance",
          "toc": "6. Orders & Acceptance",
          "blocks": [
            {
              "type": "paragraph",
              "text": "An order is accepted when we confirm it after successful payment verification. Until that confirmation, nothing has been contractually accepted — this protects both of us from payment glitches."
            },
            {
              "type": "paragraph",
              "text": "In the rare case of pricing or stock errors, we will contact you and cancel with a full refund if you choose not to proceed."
            }
          ]
        },
        {
          "id": "pricing-payment",
          "eyebrow": "07 • Money",
          "title": "Pricing & Payment",
          "toc": "7. Pricing & Payment",
          "blocks": [
            {
              "type": "paragraph",
              "text": "All prices are in **Indian Rupees**. The total shown at checkout — products plus shipping — is the final amount you pay; there is nothing extra to pay on delivery. We may update prices from time to time; the price shown at checkout is the price you pay."
            },
            {
              "type": "list",
              "items": [
                {
                  "title": "Payments:",
                  "text": "processed by Razorpay, our payment gateway partner — UPI, cards, net banking and wallets. We do not see or store your card details."
                },
                {
                  "title": "Failed payments:",
                  "text": "if a payment does not complete, no order is created and nothing is charged — your bag simply waits for you."
                }
              ],
              "icon": "check"
            }
          ]
        },
        {
          "id": "shipping-dispatch",
          "eyebrow": "08 • Logistics",
          "title": "Shipping, Packaging & Dispatch",
          "toc": "8. Shipping & Dispatch",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Orders are prepared for dispatch within **2–3 working days** of payment confirmation, and delivery anywhere in India takes **up to 7 days** from payment confirmation. The full detail — charges, complimentary tiers, tracking — lives in the Shipping & Dispatch Policy."
            },
            {
              "type": "note",
              "text": "Shipping charges and the free-shipping threshold are configured by the business and always shown at checkout before you pay."
            }
          ]
        },
        {
          "id": "cancellations-returns",
          "eyebrow": "09 • Remedies",
          "title": "Cancellations, Returns & Refunds",
          "toc": "9. Cancellations & Returns",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Orders cannot be cancelled once placed. Because we sell food, sales are final once delivered — returns, exchanges and replacements are not accepted, except genuine cases: a jar that arrives broken, transit damage, or a product that is not what you ordered, reported within 48 hours of delivery with photographs."
            },
            {
              "type": "paragraph",
              "text": "Approved claims are refunded in full, including shipping, and the payment is returned within 7 days. The complete wording is in the Returns & Refunds Policy."
            }
          ]
        },
        {
          "id": "intellectual-property",
          "eyebrow": "10 • Ownership",
          "title": "Intellectual Property & Trademarks",
          "toc": "10. Intellectual Property",
          "blocks": [
            {
              "type": "paragraph",
              "text": "The Annaadhya name, our logo, and the original text, photography and layout of this website belong to the business. Borrowing them without asking is not a compliment we can accept — write to us first; reasonable requests are usually fine."
            }
          ]
        },
        {
          "id": "non-medical",
          "eyebrow": "11 • Boundaries",
          "title": "Website Content & Non-Medical Disclaimer",
          "toc": "11. Non-Medical Disclaimer",
          "blocks": [
            {
              "type": "banner",
              "title": "Nothing on this site is medical advice.",
              "text": "Product descriptions describe origin, handling and taste — they do not diagnose, treat or prevent anything. Traditional associations belong to tradition, not to a claim we make here."
            }
          ]
        },
        {
          "id": "third-party-links",
          "eyebrow": "12 • Elsewhere",
          "title": "Third-Party Services & Links",
          "toc": "12. Third-Party Services & Links",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Some links from this site lead to third parties — courier tracking pages, for example. Their content and terms are theirs; a link is not an endorsement, and their handling of your data is described in their own policies."
            }
          ]
        },
        {
          "id": "liability",
          "eyebrow": "13 • Boundaries of Duty",
          "title": "Limitation of Liability",
          "toc": "13. Limitation of Liability",
          "blocks": [
            {
              "type": "paragraph",
              "text": "To the extent permitted by law, our liability for any claim relating to an order is limited to the order value. Nothing in this clause limits liability that cannot lawfully be limited."
            },
            {
              "type": "paragraph",
              "text": "This limit applies to the extent permitted by applicable Indian law, including the protections the Consumer Protection Act, 2019 gives you as a consumer."
            }
          ]
        },
        {
          "id": "changes",
          "eyebrow": "14 • Change Control",
          "title": "Changes to These Terms",
          "toc": "14. Changes to These Terms",
          "blocks": [
            {
              "type": "paragraph",
              "text": "We may update these terms as the business evolves; the price shown at checkout and the terms visible here at the time of your order govern that order. The review date at the top of this page records when the document last changed."
            }
          ]
        },
        {
          "id": "governing-law",
          "eyebrow": "15 • Legal Frame",
          "title": "Governing Law & Jurisdiction",
          "toc": "15. Governing Law",
          "blocks": [
            {
              "type": "paragraph",
              "text": "These terms are governed by the laws of India, and the courts at **Meerut, Uttar Pradesh** have exclusive jurisdiction."
            },
            {
              "type": "note",
              "text": "Most disputes never reach that stage: start with the contact page, and a working day of honest conversation usually settles it."
            }
          ]
        },
        {
          "id": "contact-terms",
          "eyebrow": "16 • Direct Touchpoint",
          "title": "Contact & Support",
          "toc": "16. Contact & Support",
          "blocks": [
            {
              "type": "paragraph",
              "text": "Questions about these terms, an order, or anything else on this page:"
            },
            {
              "type": "cta",
              "label": "Contact our support team",
              "href": "/contact",
              "note": "Every enquiry is recorded, and we reply within one working day, Monday to Saturday."
            }
          ]
        }
      ]
    },
    "seo": {
      "description": "The ground rules for ordering from Annaadhya — accounts, orders, prices, payments, no-cancellation and final-sale rules, liability and governing law."
    }
  }
];

/* =============================== contact =============================== */

const CONTACT_PAGE: BuiltinPageDefault = {
  "slug": "contact",
  "title": "Contact",
  "pageType": "document",
  "content": {
    "kind": "document",
    "lede": "Questions about our honey harvests, Kashmiri saffron, or putting together a thoughtful gift? Send us a message — every enquiry is read by our team and answered by email.",
    "sections": [
      {
        "id": "write-to-us",
        "eyebrow": "We’re here to help",
        "title": "Let’s Talk. We’d Love to Hear From You.",
        "blocks": [
          {
            "type": "list",
            "items": [
              {
                "text": "We reply within one working day"
              },
              {
                "text": "Ships across India"
              }
            ]
          },
          {
            "type": "image",
            "src": "/images/hero-pantry-still-life.webp",
            "alt": "A warm still life of honey jars, saffron and dry fruits arranged on a sunlit table",
            "caption": "Thoughtfully sourced, honestly described"
          }
        ]
      },
      {
        "id": "reaching-our-team",
        "title": "Reaching our team",
        "blocks": [
          {
            "type": "cards",
            "cols": 2,
            "items": [
              {
                "title": "Email",
                "text": "For product, order and gifting questions — we reply within one working day."
              },
              {
                "title": "Order support",
                "text": "Dispatch status and courier tracking live on each order in your account — having your order number handy helps us help you faster."
              },
              {
                "title": "Products & sourcing",
                "text": "Curious about our honey harvests, saffron lots or dry-fruit origins? Every product page states what is verified for the batch on sale."
              },
              {
                "title": "Gifting & bulk",
                "text": "Festive hampers, employee welcomes and client gifts. Write with the occasion, the budget per gift and the quantity — we respond with what we can genuinely offer."
              }
            ]
          },
          {
            "type": "note",
            "title": "Reply time",
            "text": "We reply within one working day, Monday to Saturday."
          },
          {
            "type": "note",
            "title": "Sourcing you can verify",
            "text": "We publish only what we can verify with supplier documents for the batch being sold — when a batch has test documentation, the product page states exactly what was tested and by whom."
          },
          {
            "type": "cta",
            "label": "Read our story",
            "href": "/about"
          },
          {
            "type": "note",
            "title": "Privacy & discretion",
            "text": "Your message and contact details are used only to respond to your enquiry and are never sold or shared. See our privacy policy."
          }
        ]
      }
    ]
  },
  "seo": {
    "description": "Questions about orders, products, sourcing or gifting? Message the Annaadhya team — every enquiry is read and answered by email."
  }
};

/* ============================== assembly =============================== */

/** Defaults for built-in storefront pages, in storefront navigation order. */
export const BUILTIN_PAGES: BuiltinPageDefault[] = [
  OUR_STORY_PAGE,
  FAQ_PAGE,
  ...POLICY_PAGES,
  CONTACT_PAGE,
];
