import { useMemo, useState } from 'react';
import { Check, Ruler, X } from 'lucide-react';
import type { Product } from '../lib/types';

export type BodyBuild = 'slim' | 'regular' | 'broad';
export type FitPreference = 'regular' | 'relaxed';
export type FootWidth = 'narrow' | 'regular' | 'wide';

export interface FitProfile {
  heightCm: number;
  weightKg: number;
  bodyBuild: BodyBuild;
  fitPreference: FitPreference;
  footLengthCm: number;
  footWidth: FootWidth;
}

export const FIT_PROFILE_STORAGE_KEY = 'twr_fit_profile_v1';

export const DEFAULT_FIT_PROFILE: FitProfile = {
  heightCm: 173, // 5'8"
  weightKg: 68,
  bodyBuild: 'regular',
  fitPreference: 'regular',
  footLengthCm: 26.0,
  footWidth: 'regular',
};

export function loadStoredFitProfile(): FitProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(FIT_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FitProfile>;
    if (
      typeof parsed.heightCm === 'number' &&
      typeof parsed.weightKg === 'number' &&
      (parsed.bodyBuild === 'slim' || parsed.bodyBuild === 'regular' || parsed.bodyBuild === 'broad')
    ) {
      return {
        heightCm: Math.min(205, Math.max(145, parsed.heightCm)),
        weightKg: Math.min(140, Math.max(38, parsed.weightKg)),
        bodyBuild: parsed.bodyBuild,
        fitPreference: parsed.fitPreference === 'relaxed' ? 'relaxed' : 'regular',
        footLengthCm:
          typeof parsed.footLengthCm === 'number'
            ? Math.min(31, Math.max(22, parsed.footLengthCm))
            : 26.0,
        footWidth:
          parsed.footWidth === 'narrow' || parsed.footWidth === 'wide' ? parsed.footWidth : 'regular',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveFitProfile(profile: FitProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FIT_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return { feet, inches };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * 2.54);
}

const TOP_SIZE_CHART = [
  { size: 'XS', chest: '38', shoulder: '17.0', length: '26.5', height: "5'2\"–5'6\"", weight: '45–55 kg' },
  { size: 'S', chest: '40', shoulder: '17.8', length: '27.5', height: "5'4\"–5'8\"", weight: '54–64 kg' },
  { size: 'M', chest: '42', shoulder: '18.5', length: '28.5', height: "5'6\"–5'10\"", weight: '63–74 kg' },
  { size: 'L', chest: '44', shoulder: '19.3', length: '29.5', height: "5'8\"–6'0\"", weight: '73–84 kg' },
  { size: 'XL', chest: '46', shoulder: '20.0', length: '30.5', height: "5'9\"–6'2\"", weight: '83–95 kg' },
  { size: 'XXL', chest: '48', shoulder: '20.8', length: '31.5', height: "5'10\"–6'4\"", weight: '94–110 kg' },
];

const BOTTOM_SIZE_CHART = [
  { size: '26', waist: '26–27', hip: '36', outseam: '39.5', height: "5'2\"–5'6\"", weight: '44–52 kg' },
  { size: '28', waist: '28–29', hip: '38', outseam: '40.0', height: "5'4\"–5'8\"", weight: '52–60 kg' },
  { size: '30', waist: '30–31', hip: '40', outseam: '40.5', height: "5'6\"–5'10\"", weight: '60–69 kg' },
  { size: '32', waist: '32–33', hip: '42', outseam: '41.0', height: "5'7\"–6'0\"", weight: '69–78 kg' },
  { size: '34', waist: '34–35', hip: '44', outseam: '41.5', height: "5'8\"–6'2\"", weight: '78–88 kg' },
  { size: '36', waist: '36–37', hip: '46', outseam: '42.0', height: "5'9\"–6'3\"", weight: '88–100 kg' },
];

const FOOTWEAR_SIZE_CHART = [
  { uk: '6', eu: '40', cm: '25.0 cm', inches: '9.8 in' },
  { uk: '7', eu: '41', cm: '26.0 cm', inches: '10.2 in' },
  { uk: '8', eu: '42', cm: '26.8 cm', inches: '10.6 in' },
  { uk: '9', eu: '43', cm: '27.7 cm', inches: '10.9 in' },
];

export type GarmentKind = 'tops' | 'bottoms' | 'footwear';

export function detectProductSizeProfile(product: Product): {
  kind: GarmentKind;
  alphaSizes: string[];
  waistSizes: string[];
  shoeSizes: string[];
} {
  const alphaRank = new Set(['XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL']);
  const waistRank = new Set(['26', '28', '30', '32', '34', '36', '38']);
  const shoeRank = new Set(['5', '6', '7', '8', '9', '10', '11']);

  const alphaSizes = product.sizes.filter((s) => alphaRank.has(s.toUpperCase()));
  const waistSizes = product.sizes.filter((s) => waistRank.has(s));
  const shoeSizes = product.sizes.filter((s) => shoeRank.has(s));

  if (shoeSizes.length > 0 && product.category === 'Accessories') {
    return { kind: 'footwear', alphaSizes, waistSizes, shoeSizes };
  }
  if (
    waistSizes.length > 0 &&
    (product.category === 'Trousers' || product.category === 'Jeans' || alphaSizes.length === 0)
  ) {
    return { kind: 'bottoms', alphaSizes, waistSizes, shoeSizes };
  }
  return { kind: 'tops', alphaSizes, waistSizes, shoeSizes };
}

function matchAlphaSizeToAvailable(ideal: string, available: string[]): { size: string; exact: boolean } {
  const order = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const normalize = (s: string) => (s.toUpperCase() === '2XL' ? 'XXL' : s.toUpperCase());

  const exactMatch = available.find((s) => normalize(s) === ideal);
  if (exactMatch) return { size: exactMatch, exact: true };

  const targetIdx = order.indexOf(ideal);
  let best = available[0] || ideal;
  let bestDist = 999;
  for (const av of available) {
    const idx = order.indexOf(normalize(av));
    if (idx === -1) continue;
    const dist = Math.abs(idx - targetIdx);
    // Prefer sizing up slightly over sizing down when equidistant
    if (dist < bestDist || (dist === bestDist && idx > targetIdx)) {
      bestDist = dist;
      best = av;
    }
  }
  return { size: best, exact: false };
}

function matchNumericSizeToAvailable(idealNum: number, available: string[]): { size: string; exact: boolean } {
  const nums = available
    .map((s) => ({ raw: s, num: Number(s) }))
    .filter((item) => Number.isFinite(item.num));
  if (nums.length === 0) return { size: available[0] || String(idealNum), exact: false };

  const exact = nums.find((n) => n.num === idealNum);
  if (exact) return { size: exact.raw, exact: true };

  let best = nums[0];
  let bestDist = 999;
  for (const item of nums) {
    const dist = Math.abs(item.num - idealNum);
    if (dist < bestDist || (dist === bestDist && item.num > idealNum)) {
      bestDist = dist;
      best = item;
    }
  }
  return { size: best.raw, exact: false };
}

export interface FitRecommendation {
  primarySize: string;
  secondaryWaistSize?: string;
  idealLabel: string;
  estimatedChestIn?: number;
  estimatedWaistIn?: number;
  estimatedFootCm?: number;
  note: string;
  exactMatch: boolean;
}

export function recommendBestSize(product: Product, profile: FitProfile): FitRecommendation {
  const detected = detectProductSizeProfile(product);

  if (detected.kind === 'footwear') {
    const effectiveCm =
      profile.footLengthCm + (profile.footWidth === 'wide' ? 0.5 : profile.footWidth === 'narrow' ? -0.2 : 0);
    const idealUk =
      effectiveCm <= 25.3 ? 6 : effectiveCm <= 26.2 ? 7 : effectiveCm <= 27.1 ? 8 : 9;
    const matched = matchNumericSizeToAvailable(idealUk, detected.shoeSizes);
    return {
      primarySize: matched.size,
      idealLabel: `UK ${idealUk}`,
      estimatedFootCm: Number(effectiveCm.toFixed(1)),
      exactMatch: matched.exact,
      note: matched.exact
        ? `Fits ${profile.footLengthCm.toFixed(1)} cm foot length (${profile.footWidth} width) comfortably.`
        : `Ideal is UK ${idealUk}; closest stocked size is UK ${matched.size}.`,
    };
  }

  const buildChestAdj = profile.bodyBuild === 'broad' ? 2.0 : profile.bodyBuild === 'slim' ? -1.2 : 0;
  const buildWaistAdj = profile.bodyBuild === 'broad' ? 1.8 : profile.bodyBuild === 'slim' ? -1.0 : 0;
  const fitChestAdj = profile.fitPreference === 'relaxed' ? 1.2 : 0;
  const fitWaistAdj = profile.fitPreference === 'relaxed' ? 0.8 : 0;

  const chestScore =
    26 +
    profile.weightKg * 0.215 +
    (profile.heightCm - 165) * 0.04 +
    buildChestAdj +
    fitChestAdj;

  const waistScore =
    19.5 +
    profile.weightKg * 0.175 -
    (profile.heightCm - 170) * 0.04 +
    buildWaistAdj +
    fitWaistAdj;

  const idealTop =
    chestScore < 38.8
      ? 'XS'
      : chestScore < 40.8
      ? 'S'
      : chestScore < 42.9
      ? 'M'
      : chestScore < 45.2
      ? 'L'
      : chestScore < 47.4
      ? 'XL'
      : 'XXL';

  const waistCandidates = [26, 28, 30, 32, 34, 36];
  const idealWaist =
    waistCandidates.find((w) => waistScore <= w + 0.7) ?? waistCandidates[waistCandidates.length - 1];

  if (detected.kind === 'bottoms') {
    const matched = matchNumericSizeToAvailable(idealWaist, detected.waistSizes);
    return {
      primarySize: matched.size,
      idealLabel: `Waist ${idealWaist}`,
      estimatedWaistIn: Math.round(waistScore),
      exactMatch: matched.exact,
      note: matched.exact
        ? `Estimated waist ~${Math.round(waistScore)} in (${profile.bodyBuild} build · ${profile.fitPreference} fit).`
        : `Ideal waist is ${idealWaist}; closest available size on this item is ${matched.size}.`,
    };
  }

  const topPool = detected.alphaSizes.length > 0 ? detected.alphaSizes : product.sizes;
  const matchedTop = matchAlphaSizeToAvailable(idealTop, topPool);
  const matchedWaist =
    detected.waistSizes.length > 0
      ? matchNumericSizeToAvailable(idealWaist, detected.waistSizes)
      : undefined;

  return {
    primarySize: matchedTop.size,
    secondaryWaistSize: matchedWaist?.size,
    idealLabel: idealTop,
    estimatedChestIn: Math.round(chestScore),
    estimatedWaistIn: Math.round(waistScore),
    exactMatch: matchedTop.exact,
    note: matchedWaist
      ? `Recommended Shirt ${matchedTop.size} (Chest ~${Math.round(chestScore)} in) · Trouser Waist ${matchedWaist.size}.`
      : matchedTop.exact
      ? `Estimated chest ~${Math.round(chestScore)} in (${profile.bodyBuild} build · ${profile.fitPreference} fit).`
      : `Ideal size is ${idealTop}; closest available on this item is ${matchedTop.size}.`,
  };
}

interface SizeFitModalProps {
  open: boolean;
  onClose: () => void;
  product: Product;
  selectedSize: string;
  fitProfile: FitProfile;
  onSaveProfile: (next: FitProfile) => void;
  onSelectSize: (size: string) => void;
}

export function SizeFitModal({
  open,
  onClose,
  product,
  selectedSize,
  fitProfile,
  onSaveProfile,
  onSelectSize,
}: SizeFitModalProps) {
  const detected = useMemo(() => detectProductSizeProfile(product), [product]);
  const [activeTab, setActiveTab] = useState<'finder' | 'chart'>('finder');
  const [chartTab, setChartTab] = useState<GarmentKind>(detected.kind);
  const [heightUnit, setHeightUnit] = useState<'ft' | 'cm'>('ft');
  const [draft, setDraft] = useState<FitProfile>(fitProfile);

  if (!open) return null;

  const { feet, inches } = cmToFeetInches(draft.heightCm);
  const recommendation = recommendBestSize(product, draft);

  const updateDraft = (patch: Partial<FitProfile>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    onSaveProfile(next);
  };

  const applyRecommended = (sizeToApply: string) => {
    onSaveProfile(draft);
    onSelectSize(sizeToApply);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#17191B]/65 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#F5F3EE] max-w-2xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-7 border border-[#17191B]/15"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-[#17191B]/10">
          <div>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#737B80] mb-1">
              <Ruler className="w-3.5 h-3.5 text-[#294C45]" />
              <span>TWRSTOREE Fit Guide</span>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[200px] sm:max-w-xs">{product.category}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#17191B]">
              Find Your Best Size
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size chart"
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#17191B] hover:bg-white border border-transparent hover:border-[#17191B]/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#EAE6DE] mb-6 w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('finder')}
            className={`px-4 py-2 text-xs uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'finder'
                ? 'bg-[#17191B] text-[#F5F3EE] font-medium'
                : 'text-[#737B80] hover:text-[#17191B]'
            }`}
          >
            Height &amp; Weight Fit Finder
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chart')}
            className={`px-4 py-2 text-xs uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'chart'
                ? 'bg-[#17191B] text-[#F5F3EE] font-medium'
                : 'text-[#737B80] hover:text-[#17191B]'
            }`}
          >
            Measurement Chart
          </button>
        </div>

        {activeTab === 'finder' ? (
          <div className="space-y-6">
            {detected.kind === 'footwear' ? (
              <div className="bg-white border border-[#17191B]/10 p-5 space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="foot-cm-range" className="text-xs uppercase tracking-wider text-[#737B80]">
                      Foot Length (Heel to Longest Toe)
                    </label>
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#17191B]">
                      {draft.footLengthCm.toFixed(1)} cm ({(draft.footLengthCm / 2.54).toFixed(1)} in)
                    </span>
                  </div>
                  <input
                    id="foot-cm-range"
                    type="range"
                    min={23}
                    max={29.5}
                    step={0.2}
                    value={draft.footLengthCm}
                    onChange={(e) => updateDraft({ footLengthCm: Number(e.target.value) })}
                    className="w-full accent-[#294C45] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-[#737B80] mt-1">
                    <span>23.0 cm</span>
                    <span>26.0 cm</span>
                    <span>29.5 cm</span>
                  </div>
                </div>

                <div>
                  <span className="block text-xs uppercase tracking-wider text-[#737B80] mb-2">
                    Foot Width
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'narrow', label: 'Slim / Narrow' },
                        { id: 'regular', label: 'Regular' },
                        { id: 'wide', label: 'Broad / Wide' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateDraft({ footWidth: opt.id })}
                        className={`py-2.5 px-3 text-xs border transition-colors cursor-pointer ${
                          draft.footWidth === opt.id
                            ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                            : 'bg-[#F5F3EE] text-[#17191B] border-[#17191B]/15 hover:border-[#17191B]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-[#17191B]/10 p-5 space-y-5">
                {/* Height Control */}
                <div>
                  <div className="flex items-center justify-between gap-3 mb-2.5">
                    <span className="text-xs uppercase tracking-wider text-[#737B80]">
                      Your Height
                    </span>
                    <div className="flex items-center gap-1 border border-[#17191B]/15 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setHeightUnit('ft')}
                        className={`px-2.5 py-1 cursor-pointer ${
                          heightUnit === 'ft'
                            ? 'bg-[#17191B] text-[#F5F3EE]'
                            : 'text-[#737B80]'
                        }`}
                      >
                        ft / in
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeightUnit('cm')}
                        className={`px-2.5 py-1 cursor-pointer ${
                          heightUnit === 'cm'
                            ? 'bg-[#17191B] text-[#F5F3EE]'
                            : 'text-[#737B80]'
                        }`}
                      >
                        cm
                      </button>
                    </div>
                  </div>

                  {heightUnit === 'ft' ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#737B80] mb-1">Feet</label>
                        <select
                          value={feet}
                          onChange={(e) =>
                            updateDraft({ heightCm: feetInchesToCm(Number(e.target.value), inches) })
                          }
                          className="w-full px-3 py-2.5 border border-[#17191B]/15 bg-[#F5F3EE] text-sm font-mono tabular-nums"
                        >
                          {[4, 5, 6].map((f) => (
                            <option key={f} value={f}>
                              {f} ft
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#737B80] mb-1">Inches</label>
                        <select
                          value={inches}
                          onChange={(e) =>
                            updateDraft({ heightCm: feetInchesToCm(feet, Number(e.target.value)) })
                          }
                          className="w-full px-3 py-2.5 border border-[#17191B]/15 bg-[#F5F3EE] text-sm font-mono tabular-nums"
                        >
                          {Array.from({ length: 12 }).map((_, i) => (
                            <option key={i} value={i}>
                              {i} in
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex justify-between text-xs font-mono tabular-nums mb-1.5">
                        <span className="text-[#737B80]">150 cm – 198 cm</span>
                        <span className="font-semibold text-[#17191B]">{draft.heightCm} cm</span>
                      </div>
                      <input
                        type="range"
                        min={150}
                        max={198}
                        value={draft.heightCm}
                        onChange={(e) => updateDraft({ heightCm: Number(e.target.value) })}
                        className="w-full accent-[#294C45] cursor-pointer"
                      />
                    </div>
                  )}
                </div>

                {/* Weight Control */}
                <div>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <label htmlFor="fit-weight-range" className="text-xs uppercase tracking-wider text-[#737B80]">
                      Your Weight (kg)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={38}
                        max={135}
                        value={draft.weightKg}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) {
                            updateDraft({ weightKg: Math.min(135, Math.max(38, v)) });
                          }
                        }}
                        className="w-16 px-2 py-1 border border-[#17191B]/20 text-right font-mono text-sm tabular-nums bg-[#F5F3EE]"
                      />
                      <span className="text-xs text-[#737B80] font-mono">kg</span>
                    </div>
                  </div>
                  <input
                    id="fit-weight-range"
                    type="range"
                    min={40}
                    max={125}
                    value={draft.weightKg}
                    onChange={(e) => updateDraft({ weightKg: Number(e.target.value) })}
                    className="w-full accent-[#294C45] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-[#737B80] mt-1">
                    <span>40 kg</span>
                    <span>70 kg</span>
                    <span>95 kg</span>
                    <span>125 kg</span>
                  </div>
                </div>

                {/* Body Build / Fat Distribution */}
                <div>
                  <span className="block text-xs uppercase tracking-wider text-[#737B80] mb-2">
                    Body Shape / Chest &amp; Belly Build
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'slim', title: 'Slim / Lean', sub: 'Patla frame, flat stomach' },
                        { id: 'regular', title: 'Regular / Average', sub: 'Balanced chest & waist' },
                        { id: 'broad', title: 'Heavy / Broad / Belly', sub: 'Broad chest or tummy room' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateDraft({ bodyBuild: opt.id })}
                        className={`p-3 text-left border transition-colors cursor-pointer ${
                          draft.bodyBuild === opt.id
                            ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                            : 'bg-[#F5F3EE] text-[#17191B] border-[#17191B]/15 hover:border-[#17191B]'
                        }`}
                      >
                        <p className="text-xs font-semibold">{opt.title}</p>
                        <p
                          className={`text-[11px] mt-0.5 ${
                            draft.bodyBuild === opt.id ? 'text-[#F5F3EE]/80' : 'text-[#737B80]'
                          }`}
                        >
                          {opt.sub}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fit Preference */}
                <div>
                  <span className="block text-xs uppercase tracking-wider text-[#737B80] mb-2">
                    How Do You Prefer Your Fit?
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'regular', title: 'Regular / Tailored', sub: 'Clean, structured fit' },
                        { id: 'relaxed', title: 'Relaxed / Loose', sub: 'Extra breathing room' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateDraft({ fitPreference: opt.id })}
                        className={`p-3 text-left border transition-colors cursor-pointer ${
                          draft.fitPreference === opt.id
                            ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                            : 'bg-[#F5F3EE] text-[#17191B] border-[#17191B]/15 hover:border-[#17191B]'
                        }`}
                      >
                        <p className="text-xs font-semibold">{opt.title}</p>
                        <p
                          className={`text-[11px] mt-0.5 ${
                            draft.fitPreference === opt.id ? 'text-[#F5F3EE]/80' : 'text-[#737B80]'
                          }`}
                        >
                          {opt.sub}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Recommendation Output Box */}
            <div className="bg-[#294C45] text-[#F5F3EE] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#B5A58C]">
                  Best Match For You
                </p>
                <div className="flex items-baseline gap-2.5">
                  <span className="font-serif text-3xl">
                    Size {recommendation.primarySize}
                  </span>
                  {recommendation.secondaryWaistSize && (
                    <span className="font-mono text-sm text-[#B5A58C]">
                      / Waist {recommendation.secondaryWaistSize}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#F5F3EE]/85 leading-relaxed">
                  {recommendation.note}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => applyRecommended(recommendation.primarySize)}
                  className="px-5 py-3 min-h-[44px] bg-[#F5F3EE] text-[#17191B] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 hover:bg-[#B5A58C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  Apply Size {recommendation.primarySize}
                </button>
                {recommendation.secondaryWaistSize && (
                  <button
                    type="button"
                    onClick={() => applyRecommended(recommendation.secondaryWaistSize!)}
                    className="px-4 py-3 min-h-[44px] border border-[#F5F3EE]/40 text-[#F5F3EE] text-xs font-semibold uppercase tracking-[0.14em] hover:border-[#F5F3EE] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Apply {recommendation.secondaryWaistSize}
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Category Switcher */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'tops', label: 'Shirts, Tees & Hoodies' },
                  { id: 'bottoms', label: 'Trousers & Jeans' },
                  { id: 'footwear', label: 'Boots & Sneakers' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setChartTab(t.id)}
                  className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                    chartTab === t.id
                      ? 'bg-[#17191B] text-[#F5F3EE] border-[#17191B]'
                      : 'bg-white text-[#17191B] border-[#17191B]/15 hover:border-[#17191B]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="bg-white border border-[#17191B]/10 p-4 overflow-x-auto">
              {chartTab === 'tops' && (
                <table className="w-full text-left text-xs border-collapse font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-[#17191B]/15 text-[#737B80] font-sans uppercase tracking-wider">
                      <th className="py-2.5 pr-3">Size</th>
                      <th className="py-2.5 px-3">Chest (in)</th>
                      <th className="py-2.5 px-3">Shoulder (in)</th>
                      <th className="py-2.5 px-3">Length (in)</th>
                      <th className="py-2.5 px-3">Height</th>
                      <th className="py-2.5 pl-3">Weight</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#17191B]/10 text-[#17191B]">
                    {TOP_SIZE_CHART.map((row) => {
                      const available = product.sizes.find(
                        (s) => s.toUpperCase() === row.size || (row.size === 'XXL' && s.toUpperCase() === '2XL')
                      );
                      const isActive = available && selectedSize === available;
                      return (
                        <tr
                          key={row.size}
                          className={isActive ? 'bg-[#294C45]/10 font-semibold' : ''}
                        >
                          <td className="py-2.5 pr-3">
                            {available ? (
                              <button
                                type="button"
                                onClick={() => applyRecommended(available)}
                                className="underline underline-offset-2 hover:text-[#294C45] cursor-pointer font-semibold"
                              >
                                {available}
                              </button>
                            ) : (
                              row.size
                            )}
                          </td>
                          <td className="py-2.5 px-3">{row.chest}</td>
                          <td className="py-2.5 px-3">{row.shoulder}</td>
                          <td className="py-2.5 px-3">{row.length}</td>
                          <td className="py-2.5 px-3">{row.height}</td>
                          <td className="py-2.5 pl-3">{row.weight}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {chartTab === 'bottoms' && (
                <table className="w-full text-left text-xs border-collapse font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-[#17191B]/15 text-[#737B80] font-sans uppercase tracking-wider">
                      <th className="py-2.5 pr-3">Size</th>
                      <th className="py-2.5 px-3">Waist (in)</th>
                      <th className="py-2.5 px-3">Hip (in)</th>
                      <th className="py-2.5 px-3">Length (in)</th>
                      <th className="py-2.5 px-3">Height</th>
                      <th className="py-2.5 pl-3">Weight</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#17191B]/10 text-[#17191B]">
                    {BOTTOM_SIZE_CHART.map((row) => {
                      const available = product.sizes.find((s) => s === row.size);
                      const isActive = available && selectedSize === available;
                      return (
                        <tr
                          key={row.size}
                          className={isActive ? 'bg-[#294C45]/10 font-semibold' : ''}
                        >
                          <td className="py-2.5 pr-3">
                            {available ? (
                              <button
                                type="button"
                                onClick={() => applyRecommended(available)}
                                className="underline underline-offset-2 hover:text-[#294C45] cursor-pointer font-semibold"
                              >
                                {available}
                              </button>
                            ) : (
                              row.size
                            )}
                          </td>
                          <td className="py-2.5 px-3">{row.waist}</td>
                          <td className="py-2.5 px-3">{row.hip}</td>
                          <td className="py-2.5 px-3">{row.outseam}</td>
                          <td className="py-2.5 px-3">{row.height}</td>
                          <td className="py-2.5 pl-3">{row.weight}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {chartTab === 'footwear' && (
                <table className="w-full text-left text-xs border-collapse font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-[#17191B]/15 text-[#737B80] font-sans uppercase tracking-wider">
                      <th className="py-2.5 pr-4">UK / India Size</th>
                      <th className="py-2.5 px-4">EU Size</th>
                      <th className="py-2.5 px-4">Foot Length (cm)</th>
                      <th className="py-2.5 pl-4">Foot Length (in)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#17191B]/10 text-[#17191B]">
                    {FOOTWEAR_SIZE_CHART.map((row) => {
                      const available = product.sizes.find((s) => s === row.uk);
                      const isActive = available && selectedSize === available;
                      return (
                        <tr
                          key={row.uk}
                          className={isActive ? 'bg-[#294C45]/10 font-semibold' : ''}
                        >
                          <td className="py-2.5 pr-4">
                            {available ? (
                              <button
                                type="button"
                                onClick={() => applyRecommended(available)}
                                className="underline underline-offset-2 hover:text-[#294C45] cursor-pointer font-semibold"
                              >
                                UK {available}
                              </button>
                            ) : (
                              `UK ${row.uk}`
                            )}
                          </td>
                          <td className="py-2.5 px-4">{row.eu}</td>
                          <td className="py-2.5 px-4">{row.cm}</td>
                          <td className="py-2.5 pl-4">{row.inches}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div className="bg-white border border-[#17191B]/10 p-4 text-xs text-[#737B80] space-y-1.5 leading-relaxed">
              <p className="font-semibold text-[#17191B] uppercase tracking-wider text-[11px]">
                Quick Measuring Tips
              </p>
              <p>
                <strong>1. Belly / Broad Chest:</strong> Agar aapka pet (belly) ya chest thoda
                heavy hai, to regular se 1 size upar lena comfortable rahega.
              </p>
              <p>
                <strong>2. Trousers &amp; Baggy Jeans:</strong> Apni navel (naabhi) ke thoda neeche
                jahan pant pehente ho wahan ka waist inch tape se naapein.
              </p>
              <p>
                <strong>3. Easy 7-Day Exchange:</strong> Agar fit me thoda farak lage to 7 din ke
                andar size exchange kar sakte hain.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
