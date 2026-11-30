import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { classifyCheck, classifyFix, isPlainObject, logResponse, parseJson, type CheckStatus, type FixOutcomeKind } from '@/lib/fix1a';

type Client = typeof supabase;
export interface Fix1AState { last_check_at: string | null; last_check_status: CheckStatus | null; last_fix_at: string | null; cooldown_remaining_seconds: number }
export interface CheckResult { status: CheckStatus; httpStatus: number | null; message: string | null; response: Record<string, unknown> }

const errorText = (e: unknown) => e instanceof DOMException && e.name === 'AbortError' ? 'Hết thời gian chờ' : e instanceof Error ? e.message : String(e);

async function timedFetch(url: string, init: RequestInit, timeoutMs: number, fetcher: typeof fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try { return await fetcher(url, { ...init, signal: controller.signal }); } finally { clearTimeout(timer); }
}

export async function getFix1AState(client: Client = supabase): Promise<Fix1AState> {
  const { data, error } = await client.rpc('get_fix_1a_state');
  if (error) throw error;
  const d = isPlainObject(data) ? data : {};
  return {
    last_check_at: (d.last_check_at as string) ?? null,
    last_check_status: d.last_check_status === 'ok' || d.last_check_status === 'error' ? d.last_check_status : null,
    last_fix_at: (d.last_fix_at as string) ?? null,
    cooldown_remaining_seconds: Number(d.cooldown_remaining_seconds) || 0,
  };
}

/** Calls the 1A status endpoint once (no retry); never throws. */
export async function runCheck(apiBase: string, pnr: string, timeoutMs = 30000, fetcher: typeof fetch = fetch): Promise<CheckResult> {
  try {
    const res = await timedFetch(`${apiBase}/checkvechoVNA?pnr=${encodeURIComponent(pnr)}`, { method: 'GET', headers: { accept: '*/*' } }, timeoutMs, fetcher);
    const text = await res.text();
    const body = parseJson(text);
    const outcome = classifyCheck(res.status, body);
    return { status: outcome.ok ? 'ok' : 'error', httpStatus: res.status, message: outcome.message, response: logResponse(body, text) };
  } catch (e) {
    const message = errorText(e);
    return { status: 'error', httpStatus: null, message, response: { raw: message.slice(0, 500) } };
  }
}

export async function logCheck(pnr: string, result: CheckResult, userId: string, client: Client = supabase): Promise<string> {
  const { data, error } = await client.from('fix_1a_logs').insert({
    event_type: 'check', pnr, status: result.status, http_status: result.httpStatus,
    message: result.message, response: result.response as Json, triggered_by: userId,
  }).select('created_at').single();
  if (error) throw error;
  return data.created_at;
}

export type StartFix = { allowed: true; logId: string } | { allowed: false; remainingSeconds: number };
export async function startFix(client: Client = supabase): Promise<StartFix> {
  const { data, error } = await client.rpc('start_fix_1a');
  if (error) throw error;
  const d = isPlainObject(data) ? data : {};
  if (d.allowed === true && typeof d.log_id === 'string') return { allowed: true, logId: d.log_id };
  return { allowed: false, remainingSeconds: Number(d.remaining_seconds) || 0 };
}

/** Sends the restart command once (no retry); never throws. */
export async function callFix(apiBase: string, userId: string, timeoutMs = 60000, fetcher: typeof fetch = fetch): Promise<{ kind: FixOutcomeKind; httpStatus: number | null; message: string }> {
  try {
    const res = await timedFetch(`${apiBase}/api/admin/fix1a`, {
      method: 'POST', headers: { accept: '*/*', 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: userId }),
    }, timeoutMs, fetcher);
    const body = parseJson(await res.text());
    return { ...classifyFix(res.status, body), httpStatus: res.status };
  } catch (e) {
    return { kind: 'error', httpStatus: null, message: errorText(e) };
  }
}

export async function markFixFailed(logId: string, httpStatus: number | null, message: string, client: Client = supabase) {
  const { error } = await client.from('fix_1a_logs').update({ status: 'failed', http_status: httpStatus, message }).eq('id', logId);
  if (error) throw error;
}
