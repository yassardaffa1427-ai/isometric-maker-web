import { IsoObject } from './isoicon';
import { EXAMPLES_SPEC } from './skillContent';

export type ModelProvider = 'gemini' | 'openai' | 'openrouter';

export interface ModelOption {
  id: string;
  label: string;
  provider: ModelProvider;
}

export const MODEL_OPTIONS: ModelOption[] = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 hydrogen', provider: 'gemini' },
  { id: 'gemini-4-neon', label: 'Gemini 4 neon', provider: 'gemini' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 carbon', provider: 'gemini' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash', provider: 'gemini' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite', provider: 'gemini' },
  { id: 'gpt-4o-mini', label: 'GPT-4o mini', provider: 'openai' },
  { id: 'gpt-4o', label: 'GPT-4o', provider: 'openai' },
  {
    id: 'anthropic/claude-3.5-sonnet',
    label: 'Claude 3.5 Sonnet',
    provider: 'openrouter',
  },
];

export interface GeneratedIcon {
  name: string;
  objects: IsoObject[];
}

const SYSTEM_PROMPT = `You are an expert Isometric Icon Maker that converts a user's prompt into a clean, minimalist 30° isometric line-art icon specification in JSON.

## Style Rules
- Minimalist 30° isometric line-art vector icon (1px line art).
- Each icon should have 1 base plate/platform + 2–5 clean 3D geometric objects + a few crisp surface details so it remains clearly readable even at 24px–64px.
- Choose a clear, recognizable physical metaphor for the user's concept (e.g., data center = server racks on a base plate with indicator lines/LEDs, development = stacked server blocks, research = magnifying glass over a document, cloud = layered platform with rising modules).
- CRITICAL Z-ORDERING (Painter's Algorithm): Sort objects from BACK to FRONT — lowest z first, then smallest (x + y) to largest (x + y) — because later objects occlude earlier ones! Surface details (rect, circle, line, poly) must come immediately AFTER the box/cylinder they sit on.

## Coordinate System & Primitive Format
Axes: x goes down-right, y goes down-left, z goes up. Units are arbitrary (usually 0..14) and auto-scaled.
Allowed object types:
1. {"type":"box", "at":[x,y,z], "size":[w,d,h], "r": cornerRadius}
2. {"type":"cylinder", "at":[cx,cy,z], "radius": r, "height": h}
3. {"type":"rect", "plane":"xy"|"xz"|"yz", "depth": d, "rect":[u,v,w,h], "r": cornerRadius, "fill": false}
4. {"type":"circle", "plane":"xy"|"xz"|"yz", "depth": d, "center":[u,v], "radius": r, "fill": false}
5. {"type":"line", "plane":"xy"|"xz"|"yz", "depth": d, "points":[[u1,v1],[u2,v2],...]}
6. {"type":"poly", "plane":"xy"|"xz"|"yz", "depth": d, "points":[[u1,v1],...], "fill": false}

Plane mapping:
- "xy": top face, depth = z, (u, v) = (x, y)
- "xz": front-left face, depth = y (usually y + d of the box), (u, v) = (x, z)
- "yz": front-right face, depth = x (usually x + w of the box), (u, v) = (y, z)

## High-Quality Reference Examples
${JSON.stringify(EXAMPLES_SPEC)}

## Output Format
Return ONLY valid JSON (no markdown fences, no commentary) with this exact structure:
{
  "name": "Short Title Case Name (2-3 words max)",
  "objects": [ ...array of primitive objects... ]
}`;

function extractJson(raw: string): GeneratedIcon {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  const candidate =
    firstBrace !== -1 && lastBrace !== -1
      ? cleaned.slice(firstBrace, lastBrace + 1)
      : cleaned;

  const parsed = JSON.parse(candidate);

  if (parsed && Array.isArray(parsed.objects) && parsed.objects.length > 0) {
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Isometric Icon',
      objects: parsed.objects as IsoObject[],
    };
  }

  // Fallback if model returned {"icon-name": [...]} format from SKILL.md
  if (parsed && typeof parsed === 'object') {
    const entries = Object.entries(parsed);
    for (const [key, val] of entries) {
      if (Array.isArray(val) && val.length > 0) {
        const title = key
          .replace(/[-_]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());
        return { name: title, objects: val as IsoObject[] };
      }
    }
  }

  throw new Error('Model response did not contain a valid isometric icon spec.');
}

export interface ReferenceImage {
  base64: string;
  mimeType: string;
  name: string;
  previewUrl: string;
}

export async function generateIsometricIcon(params: {
  prompt: string;
  apiKey: string;
  model: ModelOption;
  previousIcon?: GeneratedIcon | null;
  referenceImage?: ReferenceImage | null;
}): Promise<GeneratedIcon> {
  const { prompt, apiKey, model, previousIcon, referenceImage } = params;
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('Please enter and save your API key first.');
  }

  const userMessage = previousIcon
    ? `Current icon: "${previousIcon.name}"\nCurrent spec: ${JSON.stringify(previousIcon.objects)}\n\nUser request: ${prompt}\n\nIf the user asks to modify the current icon, update its objects accordingly. If the user asks for a completely new subject, create a fresh icon spec.`
    : `Create an isometric icon for: ${prompt}`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 45000);

  try {
    if (model.provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model.id
      )}:generateContent`;

      const parts: Array<
        | { text: string }
        | { inline_data: { mime_type: string; data: string } }
      > = [];

      if (referenceImage) {
        parts.push({
          inline_data: {
            mime_type: referenceImage.mimeType,
            data: referenceImage.base64,
          },
        });
      }
      parts.push({ text: userMessage });

      const res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': trimmedKey,
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.6,
            responseMimeType: 'application/json',
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error?.message || `Gemini API error (${res.status})`);
      }

      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new Error('Empty response from Gemini API.');
      }
      return extractJson(text);
    }

    const endpoint =
      model.provider === 'openrouter'
        ? 'https://openrouter.ai/api/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${trimmedKey}`,
    };
    if (model.provider === 'openrouter') {
      headers['HTTP-Referer'] = window.location.origin;
      headers['X-Title'] = 'Isometric Icon Maker';
    }

    const userContent = referenceImage
      ? [
          { type: 'text', text: userMessage },
          {
            type: 'image_url',
            image_url: {
              url: `data:${referenceImage.mimeType};base64,${referenceImage.base64}`,
            },
          },
        ]
      : userMessage;

    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers,
      body: JSON.stringify({
        model: model.id,
        temperature: 0.6,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userContent },
        ],
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `API error (${res.status})`);
    }

    const text = data?.choices?.[0]?.message?.content;
    if (!text) {
      throw new Error('Empty response from API.');
    }
    return extractJson(text);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        'Request timed out after 45s. The model may be busy — try again or switch model.'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
