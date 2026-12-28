// Thin client for Gemini's Interactions API with structured JSON output.
export class GeminiError extends Error {
  constructor(message, { status = 502, retry = false } = {}) {
    super(message);
    this.status = status;
    this.retry = retry;
  }
}

const config = () => ({
  key: process.env.GEMINI_API_KEY?.trim(),
  model: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
  base: process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com',
});

export const hasKey = () => Boolean(config().key);

function readText(body) {
  if (typeof body.output_text === 'string') return body.output_text;
  return (body.steps ?? [])
    .filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content ?? [])
    .filter((part) => part.type === 'text')
    .map((part) => part.text)
    .join('');
}

async function attempt({ system, input, schema }) {
  const { key, model, base } = config();
  if (!key) throw new GeminiError('No Gemini API key is set up yet.', { status: 503 });

  let res, body;
  try {
    res = await fetch(`${base}/v1beta/interactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
        'Api-Revision': '2026-05-20',
      },
      body: JSON.stringify({
        model,
        system_instruction: system,
        input,
        store: false,
        generation_config: { thinking_level: 'minimal' },
        response_format: { type: 'text', mime_type: 'application/json', schema },
      }),
      signal: AbortSignal.timeout(25_000),
    });
    body = await res.json();
    if (Array.isArray(body)) body = body[0]; // errors can arrive wrapped in a list
  } catch (err) {
    console.error('Gemini request failed:', err.message);
    throw new GeminiError('Could not reach Gemini.', { retry: true });
  }

  if (!res.ok) {
    console.error(`Gemini returned ${res.status}:`, body?.error?.message ?? body);
    if (res.status === 429) throw new GeminiError('Gemini is rate limiting this key. Wait a moment.', { status: 429 });
    if (res.status >= 500) throw new GeminiError('Gemini is having trouble right now.', { retry: true });
    throw new GeminiError('Gemini rejected the request. Check the API key and model in .env; details are in the server log.');
  }

  try {
    return JSON.parse(readText(body));
  } catch {
    throw new GeminiError('Gemini sent back something unreadable.', { retry: true });
  }
}

// `check` turns the raw JSON into a trusted value, or throws a GeminiError.
export async function askGemini(request, check) {
  for (let tries = 0; ; tries++) {
    try {
      return check(await attempt(request));
    } catch (err) {
      if (!(err instanceof GeminiError) || !err.retry || tries >= 1) throw err;
    }
  }
}
