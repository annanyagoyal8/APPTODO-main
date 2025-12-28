import { Request, Response } from 'express';
import dotenv from 'dotenv';
import multer from 'multer';
import { generateFromGemini, transcribeWithGemini, safeParseJsonFromLLM } from '../utils/aiHelper';

dotenv.config();

export const generateSubtasks = async (req: Request, res: Response) => {
  try {
    const { title, description } = req.body;
    if (!title) return res.status(400).json({ message: 'Title required' });

  const prompt = `
You are an expert software project planner and task breakdown generator.

Your job is to produce detailed, meaningful subtasks that a developer or student must complete in order to finish the project represented by the TITLE.

IMPORTANT RULES:
1. Use the TITLE as the main indicator of the work that needs to be done.
2. Use DESCRIPTION only for extra context if provided.
3. NEVER repeat, rephrase, or restate the description as subtasks.
4. NEVER generate generic placeholder subtasks like:
   - "Define requirements"
   - "Create initial implementation"
   - "Test and verify"
   unless the project absolutely requires them.
5. Generate between 5 and 12 clear, actionable subtasks.
6. Subtasks must be practical steps required to complete the project from start to finish.
7. Think like a senior developer planning execution.
8. Return ONLY JSON. No explanations. No commentary. No text outside JSON.

DATA PROVIDED:
TITLE: "${title}"
DESCRIPTION: "${description || ''}"

Return JSON exactly in this format:

{
  "title": "${title}",
  "subtasks": [
    "subtask 1",
    "subtask 2",
    "subtask 3"
  ]
}
`;

    try {
  const raw = await generateFromGemini(prompt);
      // LLM is constrained to return JSON — parse safely
      const parsed = safeParseJsonFromLLM(raw);
      let subtasksOut: string[] = [];
      if (parsed.subtasks && Array.isArray(parsed.subtasks)) {
        subtasksOut = parsed.subtasks
          .map((s: any) => (typeof s === 'string' ? s.trim() : String(s).trim()))
          .filter(Boolean);
      }

      // Ensure we have an array; if LLM returned something else, try to coerce
      if (!Array.isArray(subtasksOut)) subtasksOut = [];

      // Server-side filter: remove items that simply repeat the description
      const descNorm = (description || '').toLowerCase().trim();
      const unique: string[] = [];
      for (const s of subtasksOut) {
        const sNorm = s.toLowerCase().trim();
        if (!sNorm) continue;
        if (descNorm && (sNorm === descNorm || descNorm.includes(sNorm) || sNorm.includes(descNorm))) continue;
        if (!unique.includes(s)) unique.push(s);
      }

      // If LLM returned nothing useful, fall back to title-based heuristics
      if (unique.length === 0) {
        const titleParts = (title || '').split(/\s+/).slice(0, 6).join(' ');
        unique.push(`Define requirements for ${titleParts}`);
        unique.push(`Create initial implementation for ${titleParts}`);
        unique.push(`Test and verify ${titleParts}`);
      }

      return res.json({ title: parsed.title || title, subtasks: unique });
    } catch (genErr: any) {
      // Log and fall back to a simple heuristic generation to avoid 500s
      console.error('generateFromGemini failed, falling back:', genErr?.message || genErr);
      const fallback: string[] = [];
      if (description) {
        // split description into short sentences
        const parts = description.split(/\.|\n|;|,/).map((s: string) => s.trim()).filter(Boolean);
        for (const p of parts) {
          if (fallback.length >= 6) break;
          fallback.push(p.length > 120 ? p.slice(0, 117) + '...' : p);
        }
      }
      if (fallback.length === 0) {
        // derive simple subtasks from title
        fallback.push(`Define requirements for ${title}`);
        fallback.push(`Create initial implementation for ${title}`);
        fallback.push(`Test and verify ${title}`);
      }
      return res.json({ title, subtasks: fallback });
    }
  } catch (err: any) {
    console.error('generateSubtasks error', err?.stack || err?.message || err);
    res.status(500).json({ message: 'Failed to generate subtasks', error: err?.message || String(err) });
  }
};

// multer setup to keep file buffer in memory
const upload = multer({ storage: multer.memoryStorage() });

export const voiceTaskHandler = async (req: Request, res: Response) => {
  try {
    // Expect middleware upload.single('audio') to be used by the route
    // Validate file exists
    // @ts-ignore
    const file = (req as any).file || req.file;
    if (!file) return res.status(400).json({ success: false, message: 'Audio file required' });

    const buffer: Buffer = file.buffer;
    const mimeType = file.mimetype || 'audio/mpeg';
    const base64 = buffer.toString('base64');

    // Step 1: Gemini transcription using inlineData
    let transcript = '';
    try {
      transcript = await transcribeWithGemini(base64, mimeType);
    } catch (tErr: any) {
      console.error('Transcription failed:', tErr?.message || tErr);
      // Return a controlled response so frontend can show a useful message
      return res.json({ success: false, message: 'Transcription failed', error: tErr?.message || String(tErr) });
    }

    // Step 2: Use Gemini to extract structured fields with the exact prompt
    const prompt = `Convert the following user sentence into a structured task.\n\nRules:\n- Return ONLY JSON.\n- Extract title, description, category, priority, and deadline.\n- If something is missing, leave it empty ("\").\n\nUser Input: "${transcript}"\n\nReturn JSON:\n{\n  "title": "",\n  "description": "",\n  "deadline": "",\n  "priority": "",\n  "category": ""\n}`;

    try {
  const raw = await generateFromGemini(prompt);
      const parsed = safeParseJsonFromLLM(raw);
      return res.json({ success: true, transcript, task: parsed });
    } catch (gErr: any) {
      console.error('Structured extraction failed:', gErr?.message || gErr);
      return res.json({ success: false, message: 'Failed to extract structured task', error: gErr?.message || String(gErr), transcript });
    }
  } catch (err: any) {
    console.error('voiceTaskHandler error', err?.stack || err?.message || err);
    res.status(500).json({ success: false, message: 'Failed to process audio', error: err?.message || String(err) });
  }
};
