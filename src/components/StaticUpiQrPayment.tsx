import { AlertTriangle, CheckCircle2, Download, QrCode, ShieldCheck } from 'lucide-react';
import { formatINR, UPI_APPS, validateUpiUtr } from '../lib/types';

export const STATIC_UPI_QR_SRC = '/assets/twrstoree-upi-qr.png';

interface StaticUpiQrPaymentProps {
  amount: number;
  upiApp: string;
  onUpiAppChange: (app: string) => void;
  utrValue: string;
  onUtrChange: (value: string) => void;
  confirmUtrValue: string;
  onConfirmUtrChange: (value: string) => void;
  paidAck: boolean;
  onPaidAckChange: (checked: boolean) => void;
  customerPhone?: string;
  pincode?: string;
  onConfirmPaid: () => void;
  submitting?: boolean;
  qrSrc?: string;
}

export function StaticUpiQrPayment({
  amount,
  upiApp,
  onUpiAppChange,
  utrValue,
  onUtrChange,
  confirmUtrValue,
  onConfirmUtrChange,
  paidAck,
  onPaidAckChange,
  customerPhone,
  pincode,
  onConfirmPaid,
  submitting = false,
  qrSrc = STATIC_UPI_QR_SRC,
}: StaticUpiQrPaymentProps) {
  const utrValidation = validateUpiUtr(utrValue, { phone: customerPhone, pincode });
  const hasTypedUtr = utrValue.trim().length > 0;
  const utrError = hasTypedUtr && !utrValidation.valid ? utrValidation.reason : null;
  const confirmEntered = confirmUtrValue.trim().length > 0;
  const utrMismatch =
    confirmEntered && utrValue.trim() !== confirmUtrValue.trim();

  const canConfirm =
    !submitting &&
    utrValidation.valid &&
    utrValue.trim() === confirmUtrValue.trim() &&
    paidAck;

  return (
    <div className="px-4 sm:px-5 pb-6 pt-3 border-t border-[#17191B]/10 space-y-5">
      <div className="p-3 bg-[#F5F3EE] border border-[#294C45]/30 text-[11px] text-[#17191B] leading-relaxed">
        <strong>UPI Payment Verification:</strong> QR scan karke payment karein aur apna genuine{' '}
        <strong>12-digit UTR number</strong> dalein. Order confirm/place ho jayega aur hamari team
        bank credit ke sath UTR match karke parcel dispatch karegi.
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start pt-1">
        {/* Static Pure QR Code Frame */}
        <div className="sm:col-span-5 flex flex-col items-center">
          <div className="bg-[#0B0C0D] p-3 border border-[#17191B]/15 w-full max-w-[224px] aspect-square flex items-center justify-center">
            <img
              src={qrSrc}
              alt="TWRSTOREE UPI Payment QR Code"
              className="w-full h-full object-contain"
            />
          </div>
          <a
            href={qrSrc}
            download="TWRSTOREE-UPI-QR.png"
            className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#17191B] hover:text-[#294C45] underline underline-offset-4"
          >
            <Download className="w-3 h-3" />
            Save QR to Phone
          </a>
        </div>

        {/* Amount, Steps & Strict 12-Digit UTR Fields */}
        <div className="sm:col-span-7 space-y-4">
          <div className="bg-white border border-[#17191B]/10 p-3.5 flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[#737B80] inline-flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-[#294C45]" />
              Exact Amount
            </span>
            <span className="font-mono text-lg font-semibold tabular-nums text-[#17191B]">
              {formatINR(amount)}
            </span>
          </div>

          <ol className="text-xs text-[#737B80] space-y-1.5 list-decimal pl-4 leading-relaxed">
            <li>
              Scan QR using PhonePe, Google Pay, Paytm, BHIM, or any UPI app and pay{' '}
              <strong className="font-mono text-[#17191B]">{formatINR(amount)}</strong>.
            </li>
            <li>
              Select your UPI app and enter the exact{' '}
              <strong className="text-[#17191B]">12-digit numeric UTR / UPI Ref No.</strong> from
              your payment receipt.
            </li>
            <li>
              Submit karne par aapka order place ho jayega; bank credit match hone ke baad parcel
              dispatch hoga. Wrong UTR orders cancel kar diye jate hain.
            </li>
          </ol>

          {/* UPI App Selector */}
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-[#737B80] mb-1.5">
              UPI App Used *
            </span>
            <div className="flex flex-wrap gap-1.5">
              {UPI_APPS.map((appName) => (
                <button
                  key={appName}
                  type="button"
                  onClick={() => onUpiAppChange(appName)}
                  className={`px-2.5 py-1.5 text-[11px] border transition-colors cursor-pointer ${
                    upiApp === appName
                      ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                      : 'bg-white text-[#17191B] border-[#17191B]/15 hover:border-[#17191B]'
                  }`}
                >
                  {appName}
                </button>
              ))}
            </div>
          </div>

          {/* 12-Digit UTR Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="static-upi-utr-input"
                className="block text-xs uppercase tracking-wider text-[#737B80]"
              >
                12-Digit UPI UTR / Ref No. *
              </label>
              <span
                className={`font-mono text-[11px] ${
                  utrValidation.valid ? 'text-[#294C45] font-semibold' : 'text-[#737B80]'
                }`}
              >
                {utrValue.length}/12 digits
              </span>
            </div>
            <input
              id="static-upi-utr-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              required
              maxLength={12}
              value={utrValue}
              onChange={(e) => onUtrChange(e.target.value.replace(/\D/g, '').slice(0, 12))}
              placeholder="12-digit UTR number (numbers only)"
              className={`w-full px-3.5 py-2.5 bg-white border text-sm font-mono tracking-wider focus:outline-none ${
                utrError
                  ? 'border-red-700 focus:border-red-700'
                  : utrValidation.valid
                  ? 'border-[#294C45] focus:border-[#294C45]'
                  : 'border-[#17191B]/20 focus:border-[#294C45]'
              }`}
            />
            {utrError && (
              <p className="mt-1.5 text-[11px] text-red-700 inline-flex items-start gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{utrError}</span>
              </p>
            )}
          </div>

          {/* Re-enter / Confirm 12-Digit UTR */}
          <div>
            <label
              htmlFor="static-upi-utr-confirm"
              className="block text-xs uppercase tracking-wider text-[#737B80] mb-1.5"
            >
              Re-enter 12-Digit UTR to Confirm *
            </label>
            <input
              id="static-upi-utr-confirm"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              required
              maxLength={12}
              value={confirmUtrValue}
              onChange={(e) => onConfirmUtrChange(e.target.value.replace(/\D/g, '').slice(0, 12))}
              onPaste={(e) => e.preventDefault()}
              placeholder="Re-type 12-digit UTR number"
              className={`w-full px-3.5 py-2.5 bg-white border text-sm font-mono tracking-wider focus:outline-none ${
                utrMismatch
                  ? 'border-red-700 focus:border-red-700'
                  : utrValidation.valid && confirmUtrValue === utrValue
                  ? 'border-[#294C45] focus:border-[#294C45]'
                  : 'border-[#17191B]/20 focus:border-[#294C45]'
              }`}
            />
            {utrMismatch && (
              <p className="mt-1.5 text-[11px] text-red-700 inline-flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                Both UTR numbers must match exactly.
              </p>
            )}
          </div>

          {/* Explicit Payment Confirmation Checkbox */}
          <label className="flex items-start gap-2.5 text-xs text-[#17191B] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={paidAck}
              onChange={(e) => onPaidAckChange(e.target.checked)}
              className="mt-0.5 accent-[#294C45] shrink-0"
            />
            <span className="leading-relaxed text-[#737B80]">
              I confirm I have actually paid{' '}
              <strong className="font-mono text-[#17191B]">{formatINR(amount)}</strong> via UPI and
              entered my real 12-digit UTR. Fake or unverified UTR orders are automatically cancelled.
            </span>
          </label>
        </div>
      </div>

      {/* Submit UTR for Verification Bar */}
      <div className="pt-4 border-t border-[#17191B]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-[11px] text-[#737B80] leading-relaxed inline-flex items-start gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#294C45] shrink-0 mt-0.5" />
          <span>
            12-digit UTR validate hone par order place hota hai; dispatch se pehle bank credit match
            check hota hai.
          </span>
        </p>
        <button
          type="button"
          disabled={!canConfirm}
          onClick={onConfirmPaid}
          className="px-6 py-3 bg-[#17191B] text-[#F5F3EE] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 hover:bg-[#294C45] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <CheckCircle2 className="w-4 h-4" />
          {submitting ? 'Confirming Order...' : 'Confirm Payment & Place Order'}
        </button>
      </div>
    </div>
  );
}
