import Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const templates = JSON.parse(
  readFileSync(join(__dirname, '../data/disclaimer_templates.json'), 'utf8')
);

let _client = null;
function getClient() {
  if (!_client) _client = new Anthropic(); // reads ANTHROPIC_API_KEY at call time
  return _client;
}

/**
 * Call 1: Extract product×country pairs from deck text.
 * Returns [{product, country}]
 */
export async function extractProductsAndCountries(deckText) {
  const makeCall = async (messages) => {
    const response = await getClient().messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: `You are a compliance analyst specialising in global payments regulation.
Your task is to read pitch deck text and identify every combination of payment product
and client jurisdiction that is explicitly referenced or strongly implied.

Payment product categories (use exact names):
- Cross-border payments
- Cash management
- Trade finance
- Cards/acquiring

Jurisdictions: Use canonical country names (United States, United Kingdom, Germany,
France, Singapore, Hong Kong, Australia, Japan, India, Brazil, Mexico, UAE, Saudi Arabia,
South Africa) or regional labels (EU, APAC, LatAm, MEA) where appropriate.

Rules:
1. Only include a pair when the deck clearly describes offering that product in that market.
2. Do not infer — only explicit or strongly implied references.
3. Deduplicate identical pairs.
4. If no pairs are found, return an empty array [].

Respond with ONLY a valid JSON array — no prose, no markdown code fences:
[{"product": "...", "country": "..."}]`,
      messages,
    });
    return response.content[0].text.trim();
  };

  const userMessage = {
    role: 'user',
    content: `Here is the full text extracted from the pitch deck:\n\n${deckText}\n\nReturn the JSON array of product×country pairs.`,
  };

  let raw = await makeCall([userMessage]);

  // Strip markdown fences if Claude added them despite instructions
  raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();

  try {
    return JSON.parse(raw);
  } catch {
    // Retry once with a corrective prompt
    const correctionMessage = {
      role: 'user',
      content: 'Return only the raw JSON array with no additional text, no markdown, no explanations.',
    };
    let retry = await makeCall([userMessage, { role: 'assistant', content: raw }, correctionMessage]);
    retry = retry.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    return JSON.parse(retry);
  }
}

/**
 * Call 2: Draft disclaimers for all product×country pairs in one batched call.
 * Returns [{id, product, country, sensitivity, disclaimerText, regulatoryRefs[], status}]
 */
export async function draftDisclaimers(pairs) {
  const templateContext = JSON.stringify(templates.templates, null, 2);

  const makeCall = async (messages) => {
    const response = await getClient().messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: `You are a senior regulatory compliance officer at a global commercial bank,
specialising in payments marketing compliance. You draft marketing disclaimers for
client pitch decks covering multiple jurisdictions.

Use the following disclaimer templates as grounding — do NOT copy them verbatim, but
ensure your output is consistent in tone, regulatory accuracy, and structure:

${templateContext}

Sensitivity tiers:
- "standard": routine disclosure, no special review required
- "elevated": heightened regulatory risk in this market (e.g. OFAC exposure, FX controls,
  special licensing) — recommend compliance review before client delivery
- "requires_legal_review": product is licensed, restricted, or under active regulatory
  scrutiny in this jurisdiction — mandatory legal sign-off before presenting to client

Jurisdiction awareness:
- US: BSA, FinCEN, OFAC, Dodd-Frank, UCC, state money transmission laws
- EU: PSD2, SEPA, MiFID II, IFR, AMLD6, GDPR, dual-use controls
- UK: PSR 2017, FCA authorisation, UK GDPR
- Singapore: MAS PSA 2019, MAS Notices, CDSA
- APAC (general): varying licensing regimes — default to "requires_legal_review"
- LatAm (Brazil/Mexico/etc.): central bank controls, FX restrictions — default to "requires_legal_review"
- MEA (UAE/Saudi/etc.): CBUAE/SAMA oversight — default to "elevated" or "requires_legal_review"

For each product×country pair, write one disclaimer object.
disclaimerText must be 2–4 sentences, plain English, maximum 350 characters.
regulatoryRefs must be 1–3 specific regulation names.

Respond with ONLY a valid JSON array — no prose, no markdown code fences:
[{
  "product": string,
  "country": string,
  "sensitivity": "standard" | "elevated" | "requires_legal_review",
  "disclaimerText": string,
  "regulatoryRefs": string[]
}]`,
      messages,
    });
    return response.content[0].text.trim();
  };

  const userMessage = {
    role: 'user',
    content: `Draft disclaimers for the following product×country pairs:\n\n${JSON.stringify(pairs, null, 2)}\n\nReturn the JSON array.`,
  };

  let raw = await makeCall([userMessage]);
  raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const correctionMessage = {
      role: 'user',
      content: 'Return only the raw JSON array with no additional text, no markdown, no explanations.',
    };
    let retry = await makeCall([userMessage, { role: 'assistant', content: raw }, correctionMessage]);
    retry = retry.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    parsed = JSON.parse(retry);
  }

  // Attach stable IDs and initial status
  return parsed.map((d, i) => ({
    id: `disc-${String(i + 1).padStart(3, '0')}`,
    product: d.product,
    country: d.country,
    sensitivity: d.sensitivity || 'standard',
    disclaimerText: d.disclaimerText,
    regulatoryRefs: d.regulatoryRefs || [],
    status: 'pending',
  }));
}
