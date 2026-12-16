import { useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, Clock, HelpCircle, MessageSquare } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { db } from '../lib/firebase';
import { sanitizeId } from '../lib/types';

export function ContactPage() {
  const { settings, showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [subject, setSubject] = useState('Order & Delivery Inquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || message.trim().length < 10) {
      showToast('Please provide your name and at least 10 characters in your message.', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      showToast('Please enter a valid email address so our team can respond.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const inquiryId = sanitizeId(`inq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const payload: Record<string, unknown> = {
        name: name.trim().slice(0, 100),
        email: email.trim().toLowerCase().slice(0, 160),
        subject: subject.trim().slice(0, 140),
        message: message.trim().slice(0, 2000),
        status: 'new',
        createdAt: serverTimestamp(),
      };
      if (orderNumber.trim()) {
        payload.orderNumber = orderNumber.trim().toUpperCase().slice(0, 32);
      }

      await setDoc(doc(db, 'contactInquiries', inquiryId), payload);
      setSubmitted(true);
      setName('');
      setEmail('');
      setOrderNumber('');
      setMessage('');
      showToast('Your message has been logged with TWRSTOREE Client Care.', 'success');
    } catch {
      showToast('Unable to submit inquiry right now. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="pb-8 border-b border-[#17191B]/10 mb-12">
        <p className="text-xs uppercase tracking-[0.18em] text-[#737B80] mb-2">Client Concierge</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#17191B]">Contact Us</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-8">
          <p className="text-[15px] text-[#737B80] leading-relaxed">
            {settings.supportChannelNote ||
              'Use the Customer Concierge form on this page for order assistance, sizing guidance, and return requests.'}
          </p>

          <div className="space-y-5 pt-4 border-t border-[#17191B]/10 text-sm">
            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#294C45] shrink-0 mt-1" />
              <div>
                <p className="font-medium text-[#17191B]">Support Hours</p>
                <p className="text-xs text-[#737B80] mt-0.5">
                  {settings.supportHours || 'Monday to Saturday, 10:00 AM – 7:00 PM IST'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MessageSquare className="w-4 h-4 text-[#294C45] shrink-0 mt-1" />
              <div>
                <p className="font-medium text-[#17191B]">Response Time</p>
                <p className="text-xs text-[#737B80] mt-0.5">
                  Every message submitted here is routed directly to the TWRSTOREE support desk and
                  answered within 1 business day.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <HelpCircle className="w-4 h-4 text-[#294C45] shrink-0 mt-1" />
              <div>
                <p className="font-medium text-[#17191B]">Self-Service Resources</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#294C45] mt-1">
                  <Link to="/track-order" className="underline underline-offset-4">
                    Track an Order
                  </Link>
                  <Link to="/faqs" className="underline underline-offset-4">
                    Read FAQs
                  </Link>
                  <Link to="/return-refund-policy" className="underline underline-offset-4">
                    Return Policy
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#17191B]/10 p-6 sm:p-10">
          {submitted ? (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-[#294C45] mx-auto stroke-[1.5]" />
              <h2 className="font-serif text-3xl text-[#17191B]">Message Received</h2>
              <p className="text-sm text-[#737B80] max-w-md mx-auto">
                Thank you for reaching out to TWRSTOREE Client Care. Our team will respond to your
                email address shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-6 py-2.5 border border-[#17191B] text-xs uppercase tracking-widest hover:bg-[#17191B] hover:text-[#F5F3EE] transition-colors cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <h2 className="font-serif text-2xl font-normal text-[#17191B]">
                Send a Direct Message
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                    Topic *
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm bg-white focus:outline-none focus:border-[#17191B]"
                  >
                    <option value="Order & Delivery Inquiry">Order &amp; Delivery Inquiry</option>
                    <option value="Sizing & Fit Advice">Sizing &amp; Fit Advice</option>
                    <option value="Return or Exchange Request">Return or Exchange Request</option>
                    <option value="Payment & Billing">Payment &amp; Billing</option>
                    <option value="General Brand Inquiry">General Brand Inquiry</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                    Order Number (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={32}
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                    placeholder="TWR-..."
                    className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm font-mono uppercase focus:outline-none focus:border-[#17191B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5">
                  Message *
                </label>
                <textarea
                  rows={5}
                  required
                  maxLength={2000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can our Client Care desk assist you today?"
                  className="w-full px-3.5 py-2.5 border border-[#17191B]/15 text-sm focus:outline-none focus:border-[#17191B]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-3.5 bg-[#17191B] text-[#F5F3EE] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#294C45] transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Inquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
