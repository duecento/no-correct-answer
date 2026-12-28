export const onVercel = () => Boolean(process.env.VERCEL);
export const isDemo = () => process.env.NCA_DEMO === '1';
export const hasKey = () => Boolean(process.env.GEMINI_API_KEY?.trim());
export const hasSupabase = () => !isDemo()
  && Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());

// Protects game tokens and folder names. Vercel needs its own, so that
// changing the Gemini key doesn't orphan every player's history.
export const secret = () => process.env.NCA_SECRET?.trim() || process.env.GEMINI_API_KEY?.trim() || '';

export function missingSetup() {
  const missing = [];
  if (!hasKey()) missing.push('GEMINI_API_KEY');
  if (onVercel() && !process.env.NCA_SECRET?.trim()) missing.push('NCA_SECRET');
  if (onVercel() && !hasSupabase()) missing.push('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  return missing;
}
