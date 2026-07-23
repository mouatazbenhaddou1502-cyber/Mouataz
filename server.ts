import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  const apiKey = process.env.GEMINI_API_KEY || '';
  console.log('Loaded API key of length:', apiKey.length);
  const ai = new GoogleGenAI({ 
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  app.post('/api/gemini/generateContent', async (req, res) => {
    const maxRetries = 8;
    let attempt = 0;
    let delay = 2000;

    while (attempt < maxRetries) {
      try {
        const payload = req.body;
        const response = await ai.models.generateContent(payload);
        const data = JSON.parse(JSON.stringify(response));
        
        try {
          data.text = response.text;
        } catch (e) {
          data.text = '';
        }
        return res.json(data);
      } catch (error: any) {
        attempt++;
        
        const errorString = JSON.stringify(error);
        const errorMessage = error.message || '';
        const errorCode = error.code || error.status || '';
        
        const isRetryable = 
          errorMessage.includes('503') || 
          errorMessage.includes('429') || 
          errorMessage.includes('high demand') || 
          errorMessage.includes('UNAVAILABLE') ||
          errorMessage.includes('Deadline Exceeded') ||
          errorString.includes('503') ||
          errorString.includes('429') ||
          errorString.includes('UNAVAILABLE') ||
          errorString.includes('Deadline Exceeded') ||
          errorCode === 503 ||
          errorCode === 429 ||
          errorCode === 504;
        
        if (isRetryable && attempt < maxRetries) {
          const jitter = Math.random() * 2000; // Increased jitter
          const waitTime = delay + jitter;
          console.warn(`Gemini API Error (Attempt ${attempt}/${maxRetries}): ${errorMessage || errorString}. Retrying in ${Math.round(waitTime)}ms...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          delay = Math.min(delay * 2, 20000); // Capped at 20s
          continue;
        }

        console.error('Gemini API Error (Final):', error);
        return res.status(500).json({ 
          error: errorMessage || 'An unexpected error occurred with the AI service.',
          details: errorString
        });
      }
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
