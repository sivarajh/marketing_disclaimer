import { Router } from 'express';
import multer, { diskStorage } from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { mkdirSync } from 'fs';
import { extractText } from '../services/pptxReader.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = join(__dirname, '../uploads');
mkdirSync(UPLOAD_DIR, { recursive: true });

// In-memory session store: sessionId → { filePath, filename }
export const sessions = new Map();

const storage = diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, _file, cb) => cb(null, `${uuidv4()}.pptx`),
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
  fileFilter: (_req, file, cb) => {
    const allowed = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    if (file.mimetype === allowed || file.originalname.endsWith('.pptx')) {
      cb(null, true);
    } else {
      cb(new Error('Only .pptx files are accepted'));
    }
  },
});

export const uploadRouter = Router();

uploadRouter.post('/', upload.single('deck'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded. Use field name "deck".' });
  }

  try {
    const sessionId = uuidv4();
    sessions.set(sessionId, {
      filePath: req.file.path,
      filename: req.file.originalname,
    });

    const extractedText = await extractText(req.file.path);

    if (!extractedText || extractedText.trim().length < 20) {
      return res.status(422).json({ error: 'Could not extract readable text from this PPTX.' });
    }

    res.json({
      sessionId,
      filename: req.file.originalname,
      extractedText,
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message });
  }
});
