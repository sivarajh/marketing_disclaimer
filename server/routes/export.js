import { Router } from 'express';
import { sessions } from './upload.js';
import { appendDisclaimersToFile } from '../services/pptxWriter.js';

export const exportRouter = Router();

exportRouter.post('/', async (req, res) => {
  const { sessionId, disclaimers } = req.body;

  if (!sessionId || !disclaimers) {
    return res.status(400).json({ error: 'sessionId and disclaimers are required.' });
  }

  const session = sessions.get(sessionId);
  if (!session) {
    return res.status(404).json({ error: 'Session not found or expired.' });
  }

  const approved = disclaimers.filter(d => d.status === 'accepted' || d.status === 'edited');
  if (approved.length === 0) {
    return res.status(400).json({ error: 'No disclaimers were accepted.' });
  }

  try {
    const outputBuffer = await appendDisclaimersToFile(session.filePath, approved);
    const outputFilename = session.filename.replace(/\.pptx$/i, '_with_disclaimers.pptx');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    res.setHeader('Content-Disposition', `attachment; filename="${outputFilename}"`);
    res.send(outputBuffer);
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ error: err.message });
  }
});
