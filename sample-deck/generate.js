// Generates a sample payments pitch deck for testing the disclaimer app.
// Usage: node generate.js
import PptxGenJS from 'pptxgenjs';

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE';
pptx.title = 'Acme Global Treasury — Payments Proposal';

const NAVY = '1A3A5C';
const WHITE = 'FFFFFF';
const ACCENT = '2E86AB';
const TEXT = '1C2B3A';
const MUTED = '6B7A8D';

function addTitleSlide(title, subtitle) {
  const s = pptx.addSlide();
  s.background = { color: NAVY };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 3.4, w: '100%', h: 0.05, fill: { color: ACCENT } });
  s.addText(title, {
    x: 0.5, y: 2.2, w: 12.33, h: 1.2,
    fontSize: 40, bold: true, color: WHITE, align: 'center',
  });
  s.addText(subtitle, {
    x: 0.5, y: 3.7, w: 12.33, h: 0.8,
    fontSize: 18, color: 'BDC3C7', align: 'center',
  });
  s.addText('CONFIDENTIAL — For Discussion Purposes', {
    x: 0.5, y: 6.8, w: 12.33, h: 0.4,
    fontSize: 9, color: '7F8C8D', align: 'center', italic: true,
  });
}

function addContentSlide(title, bullets) {
  const s = pptx.addSlide();
  s.background = { color: 'F7F9FC' };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '100%', h: 0.5, fill: { color: NAVY } });
  s.addText(title, {
    x: 0.5, y: 0.08, w: 12, h: 0.35,
    fontSize: 14, bold: true, color: WHITE,
  });
  s.addText(bullets.map(b => ({ text: b, options: { bullet: true } })), {
    x: 0.8, y: 0.9, w: 11.5, h: 6,
    fontSize: 16, color: TEXT, paraSpaceAfter: 8,
  });
}

// --- Slide 1: Title ---
addTitleSlide(
  'Acme Global Treasury',
  'Integrated Payments Solution for Multi-Jurisdictional Operations',
);

// --- Slide 2: Client overview ---
addContentSlide('Client Overview — Acme Industries', [
  'Global manufacturing conglomerate with operations in 12 countries',
  'Annual turnover: USD 4.2 billion',
  'Primary operating entities in the United States, Germany, and Singapore',
  'Expanding into Brazil and United Arab Emirates in FY2026',
  'Current banking relationships fragmented across 8 regional providers',
]);

// --- Slide 3: Objectives ---
addContentSlide('Strategic Objectives', [
  'Consolidate cross-border payments onto a single global platform',
  'Optimise working capital through integrated cash management',
  'Streamline trade finance for new supplier contracts in APAC',
  'Enable commercial card issuance for travel and procurement spend',
  'Reduce FX exposure and settlement risk across currencies',
]);

// --- Slide 4: Cross-border payments ---
addContentSlide('Proposed Solution: Cross-Border Payments', [
  'Single portal for USD, EUR, SGD, BRL, and AED transactions',
  'Same-day settlement for major corridors (US → Germany, US → Singapore)',
  'Automated SWIFT gpi tracking for all outbound payments',
  'Transparent FX pricing with pre-negotiated spreads',
  'Direct integration with SAP ERP across all operating entities',
  'Regulatory coverage: FinCEN (US), BaFin (Germany), MAS (Singapore)',
]);

// --- Slide 5: Cash management ---
addContentSlide('Proposed Solution: Cash Management', [
  'Multi-currency notional pooling structure across EEA entities',
  'Automated zero-balancing sweeps from Germany and France subsidiaries',
  'Virtual account structures for US treasury operations',
  'Real-time liquidity dashboard spanning all jurisdictions',
  'Integration with Acme\'s in-house bank model',
  'ECB-compliant interest optimisation for euro balances',
]);

// --- Slide 6: Trade finance ---
addContentSlide('Proposed Solution: Trade Finance', [
  'Documentary letters of credit for new Singapore supplier agreements',
  'Supply chain finance programme for top 20 US vendors',
  'Standby LCs to support bid/performance bonds in UAE tenders',
  'Export documentary collections for Germany → Brazil shipments',
  'Full UCP 600 compliance with multi-language advisement',
  'OFAC screening embedded into every transaction workflow',
]);

// --- Slide 7: Cards ---
addContentSlide('Proposed Solution: Commercial Cards', [
  'Virtual cards for T&E spend across all entities',
  'Purchasing cards for indirect procurement in the US and Germany',
  'Single-use virtual cards for one-time vendor payments',
  'PCI DSS Level 1 certified acquiring infrastructure',
  'Visa & Mastercard network coverage, local scheme integration in Brazil',
  'Consolidated spend analytics across all card programmes',
]);

// --- Slide 8: Geographic coverage ---
addContentSlide('Geographic Coverage & Regulatory Footprint', [
  'United States — Federal Reserve, FinCEN, OFAC regimes',
  'Germany — BaFin supervision, PSD2 compliant',
  'United Kingdom — FCA authorised payment services',
  'Singapore — MAS Major Payment Institution licence',
  'Brazil — Banco Central do Brasil foreign exchange authorisation',
  'United Arab Emirates — CBUAE regulated activities',
]);

// --- Slide 9: Implementation timeline ---
addContentSlide('Implementation Timeline', [
  'Month 1–2: Legal documentation, KYC/AML onboarding, entity mapping',
  'Month 3: US and Germany go-live (cross-border payments + cash management)',
  'Month 4: Singapore go-live (full product suite)',
  'Month 5: Trade finance rollout across all established jurisdictions',
  'Month 6: Brazil and UAE entity onboarding begins',
  'Month 7–8: Commercial cards rollout and acquirer integration',
]);

// --- Slide 10: Commercials ---
addContentSlide('Commercial Summary', [
  'Relationship pricing across all four product lines',
  'Tiered FX pricing based on aggregate monthly volumes',
  'Waived implementation fees for 3-year exclusive commitment',
  'Monthly service reviews with dedicated global relationship manager',
  'Minimum revenue commitment: USD 2.5M annually (blended)',
]);

// --- Slide 11: Next steps ---
addContentSlide('Next Steps', [
  'Sign mutual NDA and initiate formal RFP response',
  'Introduce Acme treasury team to regional product specialists',
  'Conduct site visits: Germany HQ, Singapore regional office',
  'Finalise legal and compliance documentation by end Q2',
  'Target contract signature: early Q3',
]);

// --- Slide 12: Thank you ---
addTitleSlide('Thank You', 'Questions & Discussion');

// Write output
await pptx.writeFile({ fileName: 'acme-payments-pitch.pptx' });
console.log('Created: acme-payments-pitch.pptx');
