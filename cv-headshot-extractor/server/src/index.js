import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';

import { upload } from './middleware/upload.js';
import { extractHeadshotFromPdf } from './extractHeadshot.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: false // Vite dev server / inline styles during dev
}));
app.use(compression());
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));

// ---- API ----
app.post('/api/extract-headshot', upload.single('file'), async (req, res) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const result = await extractHeadshotFromPdf(req.file.buffer);

    if (!result) {
      return res.status(200).json({ found: false, message: 'No headshot found in the CV.' });
    }

    const base64 = result.buffer.toString('base64');
    return res.status(200).json({
      found: true,
      mime: 'image/jpeg',
      filename: 'headshot.jpg',
      jpegBase64: base64,
      width: result.width,
      height: result.height
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to process PDF. Please try another file.' });
  }
});

// ---- Static in production (serve built frontend) ----
const clientDist = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get('*', (req, res) => {
  const indexPath = path.join(clientDist, 'index.html');
  res.sendFile(indexPath, err => {
    if (err) res.status(404).send('Not found');
  });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

