import { Router } from 'express';
import { extractProductsAndCountries, draftDisclaimers } from '../services/claudeService.js';

export const analyzeRouter = Router();

analyzeRouter.post('/', async (req, res) => {
  const { sessionId, extractedText } = req.body;

  if (!sessionId || !extractedText) {
    return res.status(400).json({ error: 'sessionId and extractedText are required.' });
  }

  try {
    // Step 1: Identify product×country pairs
    const pairs = await extractProductsAndCountries(extractedText);

    if (!pairs || pairs.length === 0) {
      return res.json({ sessionId, disclaimers: [] });
    }

    // Step 2: Draft disclaimers for all pairs in one call
    const disclaimers = await draftDisclaimers(pairs);

    res.json({ sessionId, disclaimers });
  } catch (err) {
    console.error('Analyze error:', err);
    res.status(500).json({ error: err.message });
  }
});
