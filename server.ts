import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { uploadBufferToCloudflareR2, verifySupabaseUser } from './server/r2Upload.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/upload-avatar', async (req, res) => {
    try {
      const user = await verifySupabaseUser(req.headers.authorization);
      if (!user) {
        res.status(401).json({ error: 'Unauthorized: valid Supabase session required.' });
        return;
      }

      const fileBase64 = typeof req.body?.fileBase64 === 'string' ? req.body.fileBase64 : '';
      const contentType = typeof req.body?.contentType === 'string' ? req.body.contentType : 'image/webp';
      if (!fileBase64) {
        res.status(400).json({ error: 'Missing fileBase64 image payload.' });
        return;
      }

      const result = await uploadBufferToCloudflareR2({
        userId: user.id,
        fileBase64,
        contentType,
      });

      res.status(200).json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload error';
      if (message.startsWith('R2_NOT_CONFIGURED:') || message.startsWith('SUPABASE_NOT_CONFIGURED:')) {
        res.status(503).json({
          error: message.replace(/^(R2_NOT_CONFIGURED|SUPABASE_NOT_CONFIGURED):\s*/, ''),
        });
        return;
      }
      if (message.startsWith('R2_UPLOAD_FAILED:')) {
        res.status(502).json({
          error: message.replace(/^R2_UPLOAD_FAILED:\s*/, ''),
        });
        return;
      }
      if (
        message === 'UNSUPPORTED_IMAGE_TYPE' ||
        message === 'IMAGE_TOO_LARGE' ||
        message === 'INVALID_IMAGE_MAGIC_BYTES'
      ) {
        res.status(400).json({ error: message });
        return;
      }
      res.status(500).json({ error: 'Failed to upload profile image.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
