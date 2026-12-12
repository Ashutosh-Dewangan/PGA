import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';

let cachedClient = null;
let cachedKeySignature = '';

function getClient() {
  if (env.aiProvider !== 'gemini') {
    const err = new Error(`Unsupported AI provider: ${env.aiProvider}`);
    err.statusCode = 503;
    throw err;
  }

  if (!env.geminiApiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.statusCode = 503;
    throw err;
  }

  if (!cachedClient || cachedKeySignature !== env.geminiApiKey) {
    cachedClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
    cachedKeySignature = env.geminiApiKey;
  }

  return cachedClient;
}

function logDiagnostic({ stageLabel, stage, status = null, code = null, message }) {
  // Never log API keys, auth tokens, or private user content
  console.error(`[PGA ${stageLabel} Diagnostic]`, {
    stage,
    provider: env.aiProvider,
    model: env.geminiModel,
    apiKeyConfigured: Boolean(env.geminiApiKey),
    status,
    code,
    message,
  });
}

function stripJsonFences(rawText) {
  const trimmed = (rawText || '').trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }
  return trimmed;
}

export async function generateGeminiResponse({
  systemInstruction,
  prompt,
  expectJson = false,
  stageLabel = 'AI',
  maxOutputTokens = 1600,
  temperature = 0.5,
}) {
  const client = getClient();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, env.aiRequestTimeout);

  try {
    const config = {
      systemInstruction,
      maxOutputTokens,
      temperature,
      abortSignal: controller.signal,
    };

    if (expectJson) {
      config.responseMimeType = 'application/json';
    }

    const response = await client.models.generateContent({
      model: env.geminiModel,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config,
    });

    const text = (response?.text || '').trim();
    if (!text) {
      const err = new Error('AI provider returned an empty response.');
      err.statusCode = 502;
      throw err;
    }

    if (!expectJson) {
      return { text };
    }

    const cleaned = stripJsonFences(text);
    const parsed = JSON.parse(cleaned);
    return { data: parsed };
  } catch (err) {
    const message =
      err?.name === 'AbortError' || controller.signal.aborted
        ? `Timed out after ${env.aiRequestTimeout}ms`
        : err?.message || 'Unknown provider failure';

    logDiagnostic({
      stageLabel,
      stage: err?.name === 'AbortError' ? 'timeout' : 'error',
      status: err?.statusCode || err?.status || null,
      code: err?.code || null,
      message: message.slice(0, 220),
    });

    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
