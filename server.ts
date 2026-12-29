import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { isAssistantId, SERVER_ASSISTANTS } from './server/assistantsConfig.ts';
import { lookupPublicYouTube } from './server/youtubeLookup.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Audio TTS requires v1beta (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface ClientHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

function getApiErrorPayload(err: unknown): { status: number; message: string } {
  const statusRaw =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;
  const rawMessage = err instanceof Error ? err.message : '';

  if (statusRaw === 401 || statusRaw === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 403,
      message:
        'La clave de Gemini no está configurada o no tiene permiso. Verifica GEMINI_API_KEY en Configuración > Secretos.',
    };
  }
  if (statusRaw === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        'Se alcanzó el límite temporal de solicitudes de IA. Intenta de nuevo en unos momentos.',
    };
  }
  if (statusRaw === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      status: 404,
      message: 'El servicio de IA solicitado no está disponible en este momento.',
    };
  }
  return {
    status: 502,
    message: 'No pudimos obtener respuesta de la IA en este momento. Intenta nuevamente.',
  };
}

function ensureApiKey(res: Response): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      error:
        'La clave GEMINI_API_KEY no está configurada todavía en el servidor. Configúrala en Configuración > Secretos para activar a Winston, Val, Sofi y Josué.',
    });
    return false;
  }
  return true;
}

function sanitizeHistory(raw: unknown): ClientHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(-6)
    .filter(
      (item): item is ClientHistoryItem =>
        typeof item === 'object' &&
        item !== null &&
        ((item as ClientHistoryItem).role === 'user' ||
          (item as ClientHistoryItem).role === 'assistant') &&
        typeof (item as ClientHistoryItem).text === 'string' &&
        (item as ClientHistoryItem).text.trim().length > 0,
    )
    .map((item) => ({
      role: item.role,
      text: item.text.trim().slice(0, 600),
    }));
}

function cleanSpeechText(text: string): string {
  return text
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/`/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 650);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.post('/api/assistants/chat', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { assistantId, message, mode, history } = req.body ?? {};
    if (!isAssistantId(assistantId)) {
      res.status(400).json({ error: 'Asistente no válido.' });
      return;
    }

    const assistant = SERVER_ASSISTANTS[assistantId];
    const isIntro = mode === 'intro';
    const userMessage = isIntro
      ? assistant.introPrompt
      : typeof message === 'string'
        ? message.trim().slice(0, 800)
        : '';

    if (!userMessage) {
      res.status(400).json({ error: 'Escribe una pregunta para continuar.' });
      return;
    }

    const safeHistory = isIntro ? [] : sanitizeHistory(history);
    const transcriptContext =
      safeHistory.length > 0
        ? `Contexto reciente de la conversación:\n${safeHistory
            .map((h) => `${h.role === 'user' ? 'Usuario' : assistant.name}: ${h.text}`)
            .join('\n')}\n\nPregunta actual del usuario: ${userMessage}`
        : userMessage;

    const extraRoundtableInstruction =
      mode === 'roundtable'
        ? `\nEn esta respuesta participas en una mesa redonda junto a Winston, Val, Sofi y Josué. Aporta únicamente el ángulo de tu especialidad (${assistant.role}) en máximo 2 oraciones breves y directas, sin repetir todo lo general.`
        : '';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: transcriptContext,
        system_instruction: `${assistant.systemInstruction}${extraRoundtableInstruction}`,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'La IA no devolvió texto esta vez. Intenta hacer tu pregunta de nuevo.',
        });
        return;
      }

      res.json({ assistantId, reply });
    } catch (err) {
      const mapped = getApiErrorPayload(err);
      console.error(`[assistants/chat:${assistantId}]`, err instanceof Error ? err.message : err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/assistants/speak', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { assistantId, text } = req.body ?? {};
    if (!isAssistantId(assistantId)) {
      res.status(400).json({ error: 'Asistente no válido.' });
      return;
    }

    const cleanText = typeof text === 'string' ? cleanSpeechText(text) : '';
    if (!cleanText) {
      res.status(400).json({ error: 'No hay texto para convertir a voz.' });
      return;
    }

    const assistant = SERVER_ASSISTANTS[assistantId];
    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: cleanText,
            annotations: [
              {
                type: 'speech_metadata',
                style: assistant.speechStyle,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'es-US',
              voice: assistant.voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({
          error: 'No se pudo generar el audio de voz en este momento.',
        });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err) {
      const mapped = getApiErrorPayload(err);
      console.error(`[assistants/speak:${assistantId}]`, err instanceof Error ? err.message : err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.get('/api/youtube/lookup', async (req: Request, res: Response) => {
    const apiKey = process.env.YOUTUBE_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_YOUTUBE_API_KEY') {
      res.status(503).json({
        error:
          'La clave YOUTUBE_API_KEY no está configurada todavía en el servidor. Agrégala en Configuración > Secretos para consultar datos públicos de YouTube Data API v3.',
      });
      return;
    }

    const query = typeof req.query.query === 'string' ? req.query.query : '';
    if (!query.trim()) {
      res.status(400).json({ error: 'Ingresa un @usuario o enlace de YouTube.' });
      return;
    }

    try {
      const result = await lookupPublicYouTube(query, apiKey);
      if (!result.data) {
        res.status(result.status).json({ error: result.error || 'No se encontraron datos.' });
        return;
      }
      res.json(result.data);
    } catch (err) {
      console.error('[youtube/lookup]', err instanceof Error ? err.message : err);
      res.status(502).json({
        error: 'Error al conectar con YouTube Data API v3. Intenta nuevamente.',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'Ruta de API no encontrada.' });
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`El Monte Social server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
