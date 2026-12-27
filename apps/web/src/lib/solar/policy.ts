import type { Energy, Inputs } from './model';

export const policyChecked = '2026-12-27';
/** First day of the last month a commissioning date may fall into. */
export const policyLastMonth = '2030-12-01';
/** EEG 2027 as published: BGBl. 2026 I No. 426 of 23 December 2026. */
export const policySource = 'https://www.recht.bund.de/eli/bund/bgbl-1/2026/426';
export const policyReservation =
  'Einspeisevergütung, Marktwertdurchleitung und Marktprämie für Anlagen ab 2027 stehen unter dem Vorbehalt der EU-Beihilfegenehmigung (§ 104 EEG 2027). Das Modell setzt die Genehmigung voraus.';
export type PolicyProfile = 'eeg2027' | 'current' | 'zero' | 'manual';
export interface PolicySettings {
  profile: PolicyProfile;
  /** 'never': the grid operator takes the power; 'immediate': direct marketing with market premium. */
  directMode: 'never' | 'immediate';
  marketPrice: number;
  solarMarketValue: number;
  /** Marketing costs the grid operator deducts from the annual market value (20 kW and more). */
  passThroughFee: number;
  marketingFee: number;
  marketingCost: number;
  technologyYear: number;
  technologyCost: number;
  meterAnnual: number;
  controlAnnual: number;
  automaticLimit: boolean;
}
/** Editable budgets and market-price sensitivities, not supplier quotes or regulated prices. */
export const policyDefaults: PolicySettings = {
  profile: 'eeg2027',
  directMode: 'never',
  marketPrice: 0.04,
  solarMarketValue: 0.04,
  passThroughFee: 0.007,
  marketingFee: 0.005,
  marketingCost: 120,
  technologyYear: 1,
  technologyCost: 250,
  meterAnnual: 50,
  controlAnnual: 50,
  automaticLimit: true,
};
const monthStart = (index: number) => Date.UTC(Math.floor(index / 12), index % 12, 1);
const monthIndex = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
function anniversary(commission: string, offset: number) {
  const [year, month, day] = commission.split('-').map(Number);
  const last = new Date(Date.UTC(year + offset, month, 0)).getUTCDate();
  return Date.UTC(year + offset, month - 1, Math.min(day, last));
}
export function continuedRate(kwp: number, commission: string) {
  const periods = Math.max(0, Math.floor((monthIndex(commission) - (2026 * 12 + 7)) / 6));
  const step = (rate: number) => Math.round(rate * 0.99 ** periods * 10000) / 10000;
  return (
    (Math.min(kwp, 10) * step(0.077) +
      Math.max(0, Math.min(kwp - 10, 30)) * step(0.0666) +
      Math.max(0, kwp - 40) * step(0.0544)) /
    kwp
  );
}
/** From this module power on: no feed-in tariff, permanent export limit (§§ 9 (2b), 21 (1) EEG 2027). */
export const smallRoofLimit = 20;
/** § 49 EEG 2027: 1 % less every six months from August 2027, rounded to 0.01 ct. EUR/kWh. */
function degressed(cents: number, commission: string) {
  const periods = Math.max(0, Math.floor((monthIndex(commission) - (2027 * 12 + 7)) / 6) + 1);
  return Math.round(cents * 0.99 ** periods * 100 + 1e-9) / 10000;
}
/**
 * EEG 2027 rates of a roof system in EUR/kWh at a date: `direct` is the reference value of the
 * market premium (§ 48), `feedIn` the tariff paid by the grid operator (§ 53), 0 from 20 kW on.
 */
export function roofRates(kwp: number, commission: string, date: string) {
  if (kwp >= smallRoofLimit) return { direct: degressed(6.2, commission), feedIn: 0 };
  const start = Number(commission.slice(0, 4));
  const year = Number(date.slice(0, 4));
  const [bonus, later] = start <= 2028 ? [8, 7.4] : [7, 6.9];
  let value = year <= 2028 ? bonus : later;
  let deduction = year <= 2028 ? 1 : 0.4;
  if (year === 2029) {
    value = start <= 2028 ? 7.5 : 7;
    deduction = 0.5;
  }
  if (start >= 2030) value = 6.4;
  const direct = degressed(value, commission);
  return { direct, feedIn: Math.round(direct * 10000 - deduction * 100) / 10000 };
}
export function validatePolicy(settings: PolicySettings, commission: string): string | null {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(commission) ||
    !Number.isFinite(Date.parse(commission)) ||
    iso(Date.parse(commission)) !== commission ||
    commission < '2026-08-01' ||
    commission > '2030-12-31'
  )
    return 'Bitte eine gültige Inbetriebnahme zwischen 01.08.2026 und 31.12.2030 wählen.';
  if (
    Object.values(settings).some(
      (v) => v === undefined || (typeof v === 'number' && (!Number.isFinite(v) || v < 0))
    )
  )
    return 'Bitte die Markt- und Technikbudgets vollständig und nichtnegativ eingeben.';
  if (
    !Number.isInteger(settings.technologyYear) ||
    settings.technologyYear < 1 ||
    settings.technologyYear > 26
  )
    return 'Mess-/Steuertechnik bitte ab Betriebsjahr 1 bis 26 annehmen (26 = außerhalb des Zeitraums).';
  return null;
}
function policyName(profile: PolicyProfile, balcony: boolean, published: boolean) {
  if (balcony) return 'Steckersolar ohne Einspeiseerlös';
  if (profile === 'eeg2027') return 'EEG 2027';
  if (profile === 'zero') return 'Nullerlös-Szenario';
  if (profile === 'manual') return 'Eigener Vergütungssatz';
  return published ? 'Veröffentlichte Regeln 2026' : 'Bisheriges EEG fortgeschrieben (Annahme)';
}
function needsTechnology(input: Inputs, law2027: boolean, market: boolean) {
  if (input.mode === 'balcony') return false;
  return law2027 ? input.kwp > 2 || market : input.kwp > 7;
}
/** Everything the rules fix at commissioning, before the first rate. */
function policyTerms(input: Inputs, commission: string, settings: PolicySettings) {
  const effective =
    settings.profile === 'eeg2027' && commission < '2027-01-01' ? 'current' : settings.profile;
  // The technical rules of the new law apply whatever is paid; only the old EEG carried on keeps its own.
  const law2027 = effective !== 'current' && commission >= '2027-01-01';
  const balcony = input.mode === 'balcony';
  const published = effective === 'current' && commission <= '2026-12-31';
  const market = effective === 'eeg2027' && !balcony && settings.directMode === 'immediate';
  const technologyNeeded = needsTechnology(input, law2027, market);
  const supportEnd = Date.UTC(Number(commission.slice(0, 4)) + 21, 0, 1);
  const technologyDate = anniversary(commission, settings.technologyYear - 1);
  const negativeFrom = Date.UTC(new Date(technologyDate).getUTCFullYear() + 1, 0, 1);
  const name = policyName(effective, balcony, published);
  return {
    ...settings,
    effective,
    commission,
    checked: policyChecked,
    source: policySource,
    name,
    published,
    law2027,
    balcony,
    market,
    /** Flat rate of the own assumption and of the old EEG; the EEG 2027 rates follow the date. */
    fixedRate: effective === 'manual' ? input.tariff : continuedRate(input.kwp, commission),
    /** Direct marketing needs operational technology; until then the grid operator takes the power. */
    marketStart: iso(technologyDate),
    supportEnd: iso(supportEnd),
    technologyNeeded,
    technologyDate: iso(technologyDate),
    negativeFrom: iso(negativeFrom),
    setupCost: technologyNeeded && settings.technologyYear === 1 ? settings.technologyCost : 0,
    limitation:
      'Szenariomodell: Monatsmittel, gleichmäßige Verteilung innerhalb eines Monats; negative Preise als frei gewählter Erlösanteil. Keine Viertelstundenabrechnung, keine automatische Förderverlängerung nach § 51a, kein MiSpeL-Netzladen oder V2G.',
  };
}
type RatePlan = ReturnType<typeof policyTerms>;
export function createPolicy(input: Inputs, commission: string, settings: PolicySettings) {
  const plan = policyTerms(input, commission, settings);
  /** Rate at commissioning before any share of unpaid export. */
  return { ...plan, rate: paidRate(plan, input, commission).rate };
}
export type PolicyPlan = ReturnType<typeof createPolicy>;
export function policyExportLimit(plan: PolicyPlan, input: Inputs, year: number) {
  if (!plan.automaticLimit || plan.balcony) return input.exportLimit;
  const operational = year >= plan.technologyYear;
  if (!plan.law2027) return operational ? 100 : 60;
  if (input.kwp >= smallRoofLimit) return 50;
  // Without a metering duty nothing is installed that would lift the limit.
  return operational && plan.technologyNeeded ? 100 : 50;
}
/** One operating year's calendar-month shares. Repeated weather months remain energy-conserving. */
function calendarShares(commission: string, year: number) {
  const start = anniversary(commission, year - 1),
    end = anniversary(commission, year);
  const shares: { month: number; date: string; share: number }[] = [];
  for (let index = monthIndex(iso(start)); monthStart(index) < end; index++) {
    const a = monthStart(index),
      b = monthStart(index + 1);
    const left = Math.max(a, start),
      right = Math.min(b, end);
    shares.push({ month: index % 12, date: iso(left), share: (right - left) / (b - a) });
  }
  return shares.map((part) => ({
    ...part,
    share:
      part.share /
      shares.filter((p) => p.month === part.month).reduce((sum, p) => sum + p.share, 0),
  }));
}
/** Annual market value, at most 10 ct (§ 23b), less marketing costs, half with a smart meter (§ 53). */
function passThroughRate(plan: RatePlan, date: string) {
  const fee = date >= plan.technologyDate ? plan.passThroughFee / 2 : plan.passThroughFee;
  return Math.max(0, Math.min(plan.solarMarketValue, 0.1) - fee);
}
/** Sales route and rate at a date, before the share of unpaid export. */
function paidRate(plan: RatePlan, input: Inputs, date: string) {
  if (plan.balcony || plan.effective === 'zero') return { phase: 'Ohne Erlös', rate: 0 };
  const supported = date < plan.supportEnd;
  if (plan.market && date >= plan.marketStart) {
    // Annual market-value premium, not a guaranteed sales price.
    const { direct } = roofRates(input.kwp, plan.commission, date);
    const premium = supported ? Math.max(0, direct - plan.solarMarketValue) : 0;
    return { phase: 'Direktvermarktung', rate: plan.marketPrice + premium };
  }
  if (!supported) return { phase: 'Ohne Fördererlös', rate: 0 };
  if (plan.effective !== 'eeg2027') return { phase: 'Fester Satz', rate: plan.fixedRate };
  if (input.kwp >= smallRoofLimit)
    return { phase: 'Marktwertdurchleitung', rate: passThroughRate(plan, date) };
  return {
    phase: 'Einspeisevergütung',
    rate: roofRates(input.kwp, plan.commission, date).feedIn,
  };
}
/** Rates by date, with market-price and negative-price assumptions kept explicit. */
export function exportTerms(plan: PolicyPlan, input: Inputs, date: string) {
  const { phase, rate } = paidRate(plan, input, date);
  const market = plan.market && date >= plan.marketStart;
  const negative = input.kwp >= 2 && (date >= plan.negativeFrom || market);
  const paid = 1 - (negative ? input.negativeShare / 100 : 0);
  return { phase, rate: rate * paid, fee: market ? plan.marketingFee : 0, market };
}
export function policyYear(plan: PolicyPlan, input: Inputs, energy: Energy, year: number) {
  let exportRevenue = 0,
    marketingCost = 0;
  const phases = new Set<string>();
  for (const part of calendarShares(plan.commission, year)) {
    const terms = exportTerms(plan, input, part.date);
    const exported = energy.monthly[part.month].export * part.share;
    exportRevenue += exported * terms.rate;
    marketingCost +=
      exported * terms.fee + (terms.market ? (plan.marketingCost / 12) * part.share : 0);
    phases.add(terms.phase);
  }
  const technologyCost =
    plan.technologyNeeded && year >= plan.technologyYear
      ? plan.meterAnnual + plan.controlAnnual
      : 0;
  const technologyInvestment =
    plan.technologyNeeded && year === plan.technologyYear && year > 1 ? plan.technologyCost : 0;
  return {
    exportRevenue,
    marketingCost,
    technologyCost,
    technologyInvestment,
    phase: [...phases].join(' / '),
    exportLimit: policyExportLimit(plan, input, year),
  };
}
