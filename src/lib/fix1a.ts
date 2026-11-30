// Pure rules for the "Fix Bug 1A" admin tool (no network, no Supabase).
export type CheckStatus = 'ok' | 'error';
export interface CheckOutcome { ok: boolean; message: string | null }
export type FixOutcomeKind = 'success' | 'running' | 'forbidden' | 'error';

export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parseJson(text: string): unknown {
  try { return JSON.parse(text); } catch { return undefined; }
}

/** OK only when HTTP 200, body is a JSON object and status === "OK". */
export function classifyCheck(httpStatus: number, body: unknown): CheckOutcome {
  if (httpStatus !== 200) return { ok: false, message: `HTTP ${httpStatus}` };
  if (!isPlainObject(body)) return { ok: false, message: 'Phản hồi không phải JSON object' };
  if (body.status !== 'OK') return { ok: false, message: `status = ${JSON.stringify(body.status ?? null)}` };
  return { ok: true, message: null };
}

/** Value stored in fix_1a_logs.response. */
export function logResponse(body: unknown, rawText: string): Record<string, unknown> {
  return isPlainObject(body) ? body : { raw: rawText.slice(0, 500) };
}

export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** HH:mm:ss dd/MM/yyyy in Asia/Ho_Chi_Minh. */
export function formatVnDateTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh', hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(date).map(p => [p.type, p.value]));
  const hour = parts.hour === '24' ? '00' : parts.hour;
  return `${hour}:${parts.minute}:${parts.second} ${parts.day}/${parts.month}/${parts.year}`;
}

export interface FixGate { lastCheck: CheckStatus | null; cooldownSeconds: number; checking: boolean; fixing: boolean }

/** Returns null when Fix may run, otherwise the reason it is disabled. */
export function fixBlockReason(g: FixGate): string | null {
  if (g.fixing) return 'Đang chạy Fix...';
  if (g.checking) return 'Đang kiểm tra trạng thái...';
  if (g.lastCheck === 'ok') return 'Hệ thống đang hoạt động bình thường, không cần Fix';
  if (g.lastCheck !== 'error') return 'Cần Check status trước khi Fix';
  if (g.cooldownSeconds > 0) return `Chỉ chạy lại Fix sau ${formatCountdown(g.cooldownSeconds)}`;
  return null;
}

export function classifyFix(httpStatus: number, body: unknown): { kind: FixOutcomeKind; message: string } {
  if (httpStatus === 200 && isPlainObject(body) && body.success === true) return { kind: 'success', message: 'ok' };
  if (httpStatus === 409) return { kind: 'running', message: 'already running' };
  if (httpStatus === 403) return { kind: 'forbidden', message: 'forbidden' };
  const detail = isPlainObject(body) && (body.message || body.detail || body.error);
  return { kind: 'error', message: detail ? String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 300) : `HTTP ${httpStatus}` };
}
