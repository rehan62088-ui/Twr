import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/types';

type PolicyType = 'shipping' | 'returns' | 'privacy' | 'terms';

export function PolicyPage({ type }: { type: PolicyType }) {
  const { settings } = useStore();

  const content: Record<
    PolicyType,
    { eyebrow: string; title: string; sections: Array<{ heading: string; body: string }> }
  > = {
    shipping: {
      eyebrow: 'Delivery & Logistics',
      title: 'Shipping Policy',
      sections: [
        {
          heading: '1. Dispatch Timelines',
          body: 'Orders fulfilled from TWRSTOREE own inventory are quality-checked and dispatched within 24–48 business hours. Supplier-direct garments are dispatched by authorized production partners according to the stated dispatch window.',
        },
        {
          heading: '2. Shipping Rates & Free Delivery',
          body: `Orders totaling ${formatINR(settings.freeShippingThreshold)} or more qualify for complimentary pan-India delivery. Orders below this threshold incur a flat shipping fee of ${formatINR(settings.standardShippingFee)}. Cash on Delivery carries a handling fee of ${formatINR(settings.codFee)} where applicable.`,
        },
        {
          heading: '3. Estimated Delivery Windows',
          body: 'Metro cities typically receive parcels within 2–4 business days after dispatch; Tier-2 and regional Indian pincodes typically take 4–6 business days. Delivery timelines are estimates and may vary during national holidays or severe weather.',
        },
        {
          heading: '4. Live Shipment Tracking',
          body: 'Once your order is handed to our courier partner (such as Shiprocket-integrated carriers), your AWB tracking number is published to your Order Tracking reference and My Account dashboard.',
        },
      ],
    },
    returns: {
      eyebrow: 'Client Assurance',
      title: 'Return & Refund Policy',
      sections: [
        {
          heading: '1. Return Eligibility Window',
          body: `TWRSTOREE accepts return requests within ${settings.returnWindowDays} calendar days from the date of delivery. Garments must be unworn, unwashed, unaltered, and returned in original packaging with all brand tags intact.`,
        },
        {
          heading: '2. How to Initiate a Return',
          body: 'Signed-in customers may initiate a return directly under My Account → Orders once an order is marked Delivered. Guest customers may submit a return request via the Contact Us page quoting their TWRSTOREE Order Number.',
        },
        {
          heading: '3. Quality Inspection & Refund Processing',
          body: 'Upon receiving the returned parcel and verifying garment condition, refunds for verified prepaid orders are processed back to the original payment method within 5–7 business days. Refunds for Cash on Delivery orders are settled via bank transfer / UPI once verified by our team.',
        },
        {
          heading: '4. Non-Returnable Items',
          body: 'Items showing signs of wear, fragrance, wash, missing tags, or items explicitly marked Final Sale at checkout are not eligible for return.',
        },
      ],
    },
    privacy: {
      eyebrow: 'Data Protection',
      title: 'Privacy Policy',
      sections: [
        {
          heading: '1. Information We Collect',
          body: 'When you place an order, create an account, or submit a support inquiry, we collect only the details necessary to fulfil your order and assist you: name, email address, mobile number, and Indian delivery address.',
        },
        {
          heading: '2. Access Control & Data Isolation',
          body: 'Customer profiles, saved addresses, and order records are stored in Google Cloud Firestore with strict security rules isolating personal data exclusively to the authenticated account owner and authorized store operations. Public order tracking exposes only non-PII status updates.',
        },
        {
          heading: '3. Payment Security',
          body: 'TWRSTOREE does not store raw debit/credit card numbers or UPI PINs on our servers. Online payment processing is delegated to PCI-DSS compliant Indian gateways (Razorpay or Cashfree) when enabled.',
        },
        {
          heading: '4. Communication & Deletion Requests',
          body: 'You may update your profile and saved addresses anytime from My Account, or contact us through the Contact Us page to request account or inquiry data removal.',
        },
      ],
    },
    terms: {
      eyebrow: 'Legal Notice',
      title: 'Terms & Conditions',
      sections: [
        {
          heading: '1. Storefront Usage & Pricing',
          body: 'All product prices on TWRSTOREE are listed in Indian Rupees (INR) inclusive of applicable Indian taxes unless explicitly stated otherwise. We reserve the right to update product availability, pricing, and promotional coupons without prior notice.',
        },
        {
          heading: '2. Order Confirmation & Verification',
          body: 'Order submission constitutes an offer to purchase. Cash on Delivery orders may undergo telephonic or address verification prior to dispatch. Online prepaid orders are confirmed strictly upon verified payment gateway settlement.',
        },
        {
          heading: '3. Intellectual Property',
          body: 'All photography, lookbook imagery, garment designs, typography, and brand marks displayed on TWRSTOREE are proprietary and may not be reproduced commercially without written consent.',
        },
        {
          heading: '4. Governing Jurisdiction',
          body: 'These Terms & Conditions are governed by the applicable laws of India.',
        },
      ],
    },
  };

  const doc = content[type];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="pb-8 border-b border-[#17191B]/10 mb-10">
        <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-2">{doc.eyebrow}</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#17191B]">{doc.title}</h1>
        <p className="text-xs text-[#737B80] mt-3">Last updated: November 2026 · TWRSTOREE India</p>
      </div>

      <div className="bg-white border border-[#17191B]/10 p-6 sm:p-10 space-y-8">
        {doc.sections.map((section) => (
          <section key={section.heading} className="space-y-2.5">
            <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-[#17191B]">
              {section.heading}
            </h2>
            <p className="text-sm text-[#737B80] leading-relaxed">{section.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
