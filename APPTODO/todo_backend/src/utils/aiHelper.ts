import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

// Load SDK dynamically to avoid hard runtime/type dependency in environments without the package
let SDK: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  SDK = require('@google/generative-ai');
} catch (e) {
  SDK = null;
}

const API_KEY = process.env.GEMINI_API_KEY || '';
if (!API_KEY) console.warn('GEMINI_API_KEY is not set. AI endpoints will fail without it.');

const REST_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

/**
 * Generate text from Gemini (prefers SDK, falls back to REST)
 * Returns the raw text content (string)
 */
export async function generateFromGemini(promptText: string): Promise<string> {
  // SDK path
  try {
    if (SDK) {
      const GenClass = SDK.GoogleGenerativeAI || SDK.GenerativeLanguageClient || SDK.default || SDK;
      let genAI: any = null;
      try {
        // try constructor styles
        genAI = new GenClass(API_KEY);
      } catch (e) {
        try {
          genAI = new GenClass({ apiKey: API_KEY });
        } catch (ee) {
          genAI = null;
        }
      }

      const model = genAI && typeof genAI.getGenerativeModel === 'function'
        ? genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
        : genAI;

      if (model && typeof model.generateContent === 'function') {
        const res = await model.generateContent({ contents: [ { parts: [ { text: promptText } ] } ] } as any);
        // SDK may provide a response.text() helper
        if (res?.response && typeof res.response.text === 'function') {
          const txt = await res.response.text();
          if (txt) return String(txt);
        }
        const out = res?.data?.candidates?.[0]?.content?.parts?.[0]?.text || res?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (out) return String(out);
      }
    }
  } catch (sdkErr: any) {
    // fall through to REST
    console.warn('Gemini SDK generateContent failed, falling back to REST:', sdkErr?.message || sdkErr);
  }

  // REST fallback
  try {
    const body = { contents: [ { parts: [ { text: promptText } ] } ] };
    const res = await axios.post(`${REST_URL}?key=${API_KEY}`, body, { headers: { 'Content-Type': 'application/json' } });
    const out = res?.data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (out) return String(out);
    throw new Error('No content in REST response');
  } catch (err: any) {
    console.error('Gemini REST generateContent failed:', err?.response?.data || err?.message || err);
    throw new Error('AI generation failed');
  }
}

/**
 * Transcribe audio using Gemini 1.5 Flash
 * base64Audio: base64-encoded audio bytes
 * mimeType: e.g. 'audio/mp3' or 'audio/mpeg' or 'audio/wav'
 */
export async function transcribeWithGemini(base64Audio: string, mimeType = 'audio/mp3') {
  // SDK attempt
  try {
    if (SDK) {
      const GenClass = SDK.GoogleGenerativeAI || SDK.GenerativeLanguageClient || SDK.default || SDK;
      let genAI: any = null;
      try {
        genAI = new GenClass(API_KEY);
      } catch (e) {
        try { genAI = new GenClass({ apiKey: API_KEY }); } catch { genAI = null; }
      }

      const model = genAI && typeof genAI.getGenerativeModel === 'function'
        ? genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
        : genAI;

      if (model && typeof model.generateContent === 'function') {
        const res = await model.generateContent({ contents: [ { parts: [ { inlineData: { mimeType, data: base64Audio } } ] } ] } as any);
        if (res?.response && typeof res.response.text === 'function') {
          const txt = await res.response.text();
          if (txt) return String(txt).trim();
        }
        const out = res?.data?.candidates?.[0]?.content?.parts?.[0]?.text || res?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (out) return String(out).trim();
      }
    }
  } catch (sdkErr: any) {
    console.warn('Gemini SDK transcription failed, falling back to REST:', sdkErr?.message || sdkErr);
  }

  // REST fallback
  try {
    const body = { contents: [ { parts: [ { inlineData: { mimeType, data: base64Audio } } ] } ] };
    const res = await axios.post(`${REST_URL}?key=${API_KEY}`, body, { headers: { 'Content-Type': 'application/json' } });
    const out = res?.data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (out) return String(out).trim();
    throw new Error('No transcript in REST response');
  } catch (err: any) {
    console.error('Gemini REST transcription failed:', err?.response?.data || err?.message || err);
    throw new Error('Gemini transcription failed');
  }
}

/**
 * Robust JSON extraction from LLM outputs.
 * Attempts to extract JSON between braces, strip fences, convert single quotes, and remove trailing commas.
 */
export function safeParseJsonFromLLM(text: string) {
  if (!text || typeof text !== 'string') throw new Error('No text to parse');

  // quick attempt: find first { and last }
  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  let candidate = first !== -1 && last !== -1 ? text.slice(first, last + 1) : text;

  const tryParse = (s: string) => {
    try { return JSON.parse(s); } catch { return null; }
  };

  // 1) direct parse
  let parsed = tryParse(candidate);
  if (parsed) return parsed;

  // 2) strip code fences and backticks
  let cleaned = text.replace(/```[\s\S]*?```/g, match => match.replace(/```/g, '')).replace(/```/g, '').trim();
  const f2 = cleaned.indexOf('{');
  const l2 = cleaned.lastIndexOf('}');
  candidate = f2 !== -1 && l2 !== -1 ? cleaned.slice(f2, l2 + 1) : cleaned;
  parsed = tryParse(candidate);
  if (parsed) return parsed;

  // 3) heuristics: replace single quotes with double, remove trailing commas
  let heur = candidate;
  heur = heur.replace(/[\u2018\u2019\u201C\u201D]/g, '"'); // smart quotes
  heur = heur.replace(/'(?=(?:[^\\']*\\'[^\\']*')*[^\\']*$)/g, '"'); // naive single->double
  heur = heur.replace(/,\s*([\]}])/g, '$1'); // trailing commas
  // ensure property names are quoted (simple heuristic)
  heur = heur.replace(/([,{\s])(\w+)\s*:/g, '$1"$2":');

  parsed = tryParse(heur);
  if (parsed) return parsed;

  // give up
  throw new Error('Failed to parse AI response as JSON');
}

