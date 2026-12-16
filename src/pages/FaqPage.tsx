import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/types';

export function FaqPage() {
  const { settings } = useStore();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = [
    {
      q: 'Where across India does TWRSTOREE deliver?',
      a: 'We ship to serviceable pin codes across all major Indian metros, Tier-1, Tier-2, and regional cities. You can verify serviceability and estimated delivery days directly on any product page using our 6-digit Pincode Checker.',
    },
    {
      q: 'What are the shipping charges and free delivery threshold?',
      a: `Orders above ${formatINR(settings.freeShippingThreshold)} qualify for complimentary standard shipping across India. Orders below this threshold carry a flat shipping fee of ${formatINR(settings.standardShippingFee)}.`,
    },
    {
      q: 'Is Cash on Delivery (COD) available?',
      a: settings.codEnabled
        ? `Yes, Cash on Delivery is available on eligible garments and serviceable pin codes across India${settings.codFee > 0 ? ` with a ₹${settings.codFee} COD handling fee` : ''}.`
        : 'Cash on Delivery is currently paused. Please pay via our UPI QR code at checkout.',
    },
    {
      q: 'How do online UPI payments work?',
      a: 'At checkout, select Pay via UPI QR, scan the QR code using PhonePe, Google Pay, Paytm, BHIM, or any Indian UPI app to pay the exact order total, and enter your 12-digit UTR / Transaction Reference ID. Our billing desk verifies every UTR before confirming dispatch.',
    },
    {
      q: 'How can I track my order after checkout?',
      a: 'Immediately after placing an order, you receive a unique TWRSTOREE order number (e.g., TWR-261119-XXXXX). Enter it on the Order Tracking page anytime to view live dispatch status and courier AWB details once shipped.',
    },
    {
      q: 'What is your return and refund window?',
      a: `Unworn, unwashed garments with original tags intact are eligible for return within ${settings.returnWindowDays} days of delivery. Signed-in customers can initiate a return directly from My Account → Orders, or reach out via Contact Us.`,
    },
    {
      q: 'How do I choose the right size?',
      a: 'Every product page includes a detailed Indian garment measurement chart in inches (Chest, Shoulder, Length, and Waist). Relaxed boxy silhouettes are cut intentionally generous—choose your standard size for the editorial drape.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="pb-8 border-b border-[#17191B]/10 mb-10">
        <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-2">Help Center</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#17191B]">
          Frequently Asked Questions
        </h1>
      </div>

      <div className="bg-white border border-[#17191B]/10 divide-y divide-[#17191B]/10">
        {faqs.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx}>
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left hover:bg-[#F5F3EE]/50 transition-colors cursor-pointer"
              >
                <span className="text-sm sm:text-base font-medium text-[#17191B]">{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#737B80] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-6 pb-6 text-sm text-[#737B80] leading-relaxed">{item.a}</div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-10 p-6 bg-white border border-[#17191B]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-serif text-xl text-[#17191B]">Still need assistance?</p>
          <p className="text-xs text-[#737B80]">
            Our Client Care desk responds within one business day.
          </p>
        </div>
        <Link
          to="/contact"
          className="px-6 py-3 bg-[#17191B] text-[#F5F3EE] text-xs uppercase tracking-widest hover:bg-[#294C45] transition-colors text-center whitespace-nowrap"
        >
          Contact Client Care
        </Link>
      </div>
    </div>
  );
}
