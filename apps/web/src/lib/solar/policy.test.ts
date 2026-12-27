import assert from 'node:assert/strict';
import test from 'node:test';
import { calculate, defaults, priceScenario, simulate } from './model';
import {
  createPolicy,
  exportTerms,
  policyDefaults,
  policyExportLimit,
  policyYear,
  roofRates,
  validatePolicy,
} from './policy';
import profile from './reference.json';

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
const input = { ...defaults, negativeShare: 0 };
const budget = { ...policyDefaults, technologyCost: 0, meterAnnual: 0, controlAnnual: 0 };

test('published dates end in 2026; commissioning in 2026 keeps its calendar support period', () => {
  const p = createPolicy(input, '2026-10-29', budget);
  assert.equal(p.effective, 'current');
  assert.equal(p.published, true);
  near(p.rate, 0.077);
  assert.equal(p.supportEnd, '2047-01-01');
  near(exportTerms(p, input, '2027-01-01').rate, 0.077);
  assert.equal(exportTerms(p, input, '2047-01-01').rate, 0);
  const future = createPolicy(input, '2027-01-15', { ...budget, profile: 'current' });
  assert.equal(future.published, false);
  assert.ok(future.name.includes('Annahme'));
});
test('EEG 2027 pays small roofs one tariff per cohort although reference value and deduction change', () => {
  const p = createPolicy(input, '2027-01-15', budget);
  assert.equal(p.name, 'EEG 2027');
  near(p.rate, 0.07);
  for (const date of ['2027-01-15', '2028-12-31', '2029-01-01', '2030-01-01', '2047-12-01']) {
    near(exportTerms(p, input, date).rate, 0.07);
    assert.equal(exportTerms(p, input, date).phase, 'Einspeisevergütung');
  }
  assert.equal(p.supportEnd, '2048-01-01');
  assert.equal(exportTerms(p, input, '2048-01-01').rate, 0);
  const at = (commission: string, date: string) => roofRates(8, commission, date);
  near(at('2028-12-31', '2028-12-31').direct, 0.0776); // 8 ct after three steps
  near(at('2027-07-31', '2028-01-01').direct, 0.08);
  near(at('2027-07-31', '2029-01-01').direct, 0.075);
  near(at('2027-07-31', '2030-01-01').direct, 0.074);
});
test('degression lowers the reference value of later cohorts every six months from August 2027', () => {
  const start = (commission: string) => roofRates(8, commission, commission);
  near(start('2027-07-31').feedIn, 0.07);
  near(start('2027-08-01').direct, 0.0792);
  near(start('2027-08-01').feedIn, 0.0692);
  near(start('2028-02-01').direct, 0.0784);
  // 2029: 7 ct after three steps = 6.79 ct, less 0.5 ct; 2030: 6.4 ct after five steps = 6.09 ct, less 0.4 ct.
  near(start('2029-01-01').feedIn, 0.0629);
  near(start('2030-01-01').feedIn, 0.0569);
  near(roofRates(8, '2029-01-01', '2030-01-01').direct, 0.067);
});
test('20 kW is the threshold for tariff, pass-through and permanent export limit', () => {
  const below = { ...input, kwp: 19.99 };
  const above = { ...input, kwp: 20 };
  const small = createPolicy(below, '2027-01-01', { ...budget, technologyYear: 3 });
  const large = createPolicy(above, '2027-01-01', { ...budget, technologyYear: 3 });
  assert.equal(exportTerms(small, below, '2027-01-01').phase, 'Einspeisevergütung');
  assert.equal(exportTerms(large, above, '2027-01-01').phase, 'Marktwertdurchleitung');
  // Marketing costs are halved once the smart meter works.
  near(exportTerms(large, above, '2028-12-31').rate, 0.04 - 0.007);
  near(exportTerms(large, above, '2029-01-01').rate, 0.04 - 0.0035);
  const high = createPolicy(above, '2027-01-01', { ...budget, solarMarketValue: 0.2 });
  near(exportTerms(high, above, '2027-01-01').rate, 0.1 - 0.0035);
  assert.deepEqual(
    [1, 2, 3, 20].map((year) => policyExportLimit(small, below, year)),
    [50, 50, 100, 100]
  );
  assert.deepEqual(
    [1, 3, 20].map((year) => policyExportLimit(large, above, year)),
    [50, 50, 50]
  );
});
test('direct marketing earns sales price plus premium, with fees only while it runs', () => {
  const direct = { ...budget, directMode: 'immediate' as const, technologyYear: 2 };
  const p = createPolicy(input, '2027-01-01', direct);
  const e = simulate(profile, input, 0);
  const uniform = { ...e, export: 1200, monthly: e.monthly.map((m) => ({ ...m, export: 100 })) };
  assert.equal(p.marketStart, '2028-01-01');
  // Until the technology works, the grid operator pays the tariff.
  const first = policyYear(p, input, uniform, 1);
  near(first.exportRevenue, 1200 * 0.07);
  near(first.marketingCost, 0);
  const second = policyYear(p, input, uniform, 2);
  near(second.exportRevenue, 1200 * 0.08);
  near(second.marketingCost, 1200 * 0.005 + 120);
  near(policyYear(p, input, uniform, 3).exportRevenue, 1200 * 0.075);
  near(policyYear(p, input, uniform, 4).exportRevenue, 1200 * 0.074);
  // After the support period only the assumed sales price is left.
  near(exportTerms(p, input, '2048-01-01').rate, 0.04);
});
test('calendar energy allocation conserves annual export for late-month and leap-day commissioning', () => {
  const e = simulate(profile, input, 0);
  for (const commission of ['2027-01-31', '2027-07-17', '2028-02-29']) {
    const p = createPolicy(input, commission, { ...budget, profile: 'manual' });
    const own = { ...input, tariff: 0.1 };
    const manual = createPolicy(own, commission, { ...budget, profile: 'manual' });
    for (const year of [1, 2, 3])
      near(policyYear(manual, own, e, year).exportRevenue, e.export * 0.1);
    assert.ok(p.commission === commission);
  }
});
test('negative-price share starts after metering year for fixed rates and immediately on direct marketing', () => {
  const own = { ...input, negativeShare: 20 };
  const p = createPolicy(own, '2027-07-01', { ...budget, technologyYear: 3 });
  assert.equal(p.negativeFrom, '2030-01-01');
  near(exportTerms(p, own, '2029-12-01').rate, 0.07);
  near(exportTerms(p, own, '2030-01-01').rate, 0.07 * 0.8);
  const direct = createPolicy(own, '2027-07-01', {
    ...budget,
    directMode: 'immediate',
    technologyYear: 1,
  });
  near(exportTerms(direct, own, '2027-07-01').rate, 0.08 * 0.8);
  near(direct.rate, 0.08);
  const small = { ...own, kwp: 1.9 };
  near(exportTerms(createPolicy(small, '2027-01-01', budget), small, '2029-01-01').rate, 0.07);
});
test('technical limits, mandatory budgets and loan principal count each cost exactly once', () => {
  const own = { ...input, kwp: 8, loanPercent: 100, interest: 0, battery: 0 };
  const p = createPolicy(own, '2027-01-01', policyDefaults);
  assert.equal(policyExportLimit(p, own, 1), 100);
  // Up to 2 kW no smart meter is due, so nothing lifts the limit.
  const tiny = { ...own, kwp: 2 };
  assert.equal(policyExportLimit(createPolicy(tiny, '2027-01-01', policyDefaults), tiny, 10), 50);
  // An own rate from 2027 on follows the same technical rules; the old EEG carried on keeps its own.
  const rules = (profile: 'manual' | 'zero' | 'current') =>
    policyExportLimit(
      createPolicy(own, '2027-01-01', { ...policyDefaults, profile, technologyYear: 3 }),
      own,
      1
    );
  assert.deepEqual([rules('manual'), rules('zero'), rules('current')], [50, 50, 60]);
  const current = createPolicy(own, '2026-10-29', {
    ...policyDefaults,
    profile: 'current',
    technologyYear: 3,
  });
  assert.equal(policyExportLimit(current, own, 1), 60);
  assert.equal(policyExportLimit(current, own, 3), 100);
  // Up to 7 kW the old EEG asks for no control technology: none is charged, so the limit stays.
  const modest = { ...own, kwp: 7 };
  const old = createPolicy(modest, '2026-10-29', policyDefaults);
  assert.equal(old.setupCost, 0);
  assert.equal(policyExportLimit(old, modest, 10), 60);
  const a = calculate(profile, own, p).without;
  near(a.principal, own.equipment + own.installation + own.electrics + own.extras + 250);
  near(a.firstYear.technologyCost, 100);
  near(a.firstYear.technologyInvestment, 0);
  const later = calculate(profile, own, { ...p, technologyYear: 3, setupCost: 0 }).without;
  near(later.investment, a.investment - 250);
  near(later.cashflows[3].technologyInvestment, 250);
  near(later.cashflows[2].technologyCost, 0);
  near(later.cashflows[3].technologyCost, 100);
});
test('zero-export-revenue and balcony cases have no market revenue or fees', () => {
  const e = simulate(profile, input, 0);
  const zero = policyYear(
    createPolicy(input, '2027-01-01', { ...budget, profile: 'zero' }),
    input,
    e,
    8
  );
  near(zero.exportRevenue + zero.marketingCost, 0);
  const b = { ...input, mode: 'balcony' as const, kwp: 1.8 };
  const p = createPolicy(b, '2027-01-01', policyDefaults);
  assert.equal(p.setupCost, 0);
  assert.equal(p.technologyNeeded, false);
  const result = policyYear(p, b, e, 8);
  near(result.exportRevenue + result.marketingCost + result.technologyCost, 0);
});
test('all electricity-price comparisons preserve the same policy cashflows', () => {
  const own = { ...input, priceChange: 2 };
  const p = createPolicy(own, '2027-01-01', policyDefaults);
  const a = calculate(profile, own, p).with;
  const b = calculate(profile, { ...own, priceChange: 4 }, p).with;
  const scenario = priceScenario(a.cashflows, own, 4);
  near(scenario[20], b.balance);
});
test('incomplete policy budgets and impossible dates are rejected', () => {
  assert.ok(validatePolicy({ ...policyDefaults, marketPrice: NaN }, '2027-01-01'));
  assert.ok(validatePolicy({ ...policyDefaults, technologyYear: 0 }, '2027-01-01'));
  // An emptied number field arrives as null.
  const empty = null as unknown as number;
  assert.ok(validatePolicy({ ...policyDefaults, technologyCost: empty }, '2027-01-01'));
  assert.ok(validatePolicy(policyDefaults, '2027-02-31'));
  assert.ok(validatePolicy(policyDefaults, '2031-01-01'));
  assert.equal(validatePolicy(policyDefaults, '2027-01-01'), null);
});

test('market premium uses a separate reference value, not a guaranteed sales-price floor', () => {
  const own = { ...input, kwp: 25 };
  const p = createPolicy(own, '2028-01-01', {
    ...budget,
    directMode: 'immediate',
    marketPrice: 0.03,
    solarMarketValue: 0.04,
  });
  near(exportTerms(p, own, '2028-01-01').rate, 0.03 + 0.0614 - 0.04);
});
