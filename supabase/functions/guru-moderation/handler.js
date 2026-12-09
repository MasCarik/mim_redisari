import {ModerationError, limits, validateInput, decodeProviderOutput, providerFormat, referencesFor, buildMessages} from './validation.js';
const origins = new Set(['https://mim-redisari.vercel.app', 'http://127.0.0.1:8787', 'http://localhost:8787']);
const error = (status, code) => new ModerationError(status, code);

// Stream byte limits apply even when Content-Length is absent or false.
export async function readJSON(message, max, signal) {
  if (Number(message.headers.get('content-length') || 0) > max) throw error(413, 'body_limit');
  const reader = message.body?.getReader();
  if (!reader) throw error(400, 'invalid_json');
  let size = 0; const chunks = [];
  const abort = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener('abort', abort, {once: true});
  try {
    if (signal.aborted) throw error(504, 'timeout');
    while (true) {
      const {done, value} = await reader.read();
      if (signal.aborted) throw error(504, 'timeout');
      if (done) break;
      size += value.byteLength;
      if (size > max) throw error(413, 'body_limit');
      chunks.push(value);
    }
    const bytes = new Uint8Array(size); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    try { return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes)); }
    catch { throw error(400, 'invalid_json'); }
  } finally {
    signal.removeEventListener('abort', abort);
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export async function authenticate(req, config, fetcher, signal) {
  const authorization = req.headers.get('authorization') || '';
  // Shape check is not verification. Auth server validates signature/expiry/session.
  if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(authorization) || authorization.length > 8192) throw error(401, 'authentication_required');
  const headers = {apikey: config.key, Authorization: authorization, 'Content-Type': 'application/json'};
  const response = await fetcher(config.url + '/auth/v1/user', {headers, signal, redirect: 'error'});
  if (!response.ok) { await response.body?.cancel(); throw error(response.status >= 500 ? 503 : 401, 'authentication_required'); }
  const user = await readJSON(response, 16384, signal);
  if (!user || typeof user.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)
    || user.role !== 'authenticated' || user.is_anonymous === true) throw error(401, 'authentication_required');
  // Existing SECURITY DEFINER RPC checks confirmed/not deleted/not banned + active
  // membership using auth.uid(). No user ID argument, service role or workspace read.
  const member = await fetcher(config.url + '/rest/v1/rpc/guru_member', {method: 'POST', headers, body: '{}', signal, redirect: 'error'});
  if (!member.ok) { await member.body?.cancel(); throw error(503, 'membership_unavailable'); }
  if (await readJSON(member, 64, signal) !== true) throw error(403, 'guru_access_required');
  return user.id;
}

export function createHandler({env, registry, fetcher = globalThis.fetch, now = Date.now, diagnostic = () => {}}) {
  const references = referencesFor(registry);
  const buckets = new Map(); let inFlight = 0, globalCount = 0, globalUntil = 0;
  return async function handle(req) {
    const origin = req.headers.get('origin');
    const cors = {'Vary': 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS',
      ...(origin && origins.has(origin) ? {'Access-Control-Allow-Origin': origin} : {})};
    const json = (data, status = 200) => new Response(JSON.stringify(data), {status, headers: {...cors, 'Content-Type': 'application/json', ...(status === 429 ? {'Retry-After': '60'} : {})}});
    if (origin && !origins.has(origin)) return json({error: 'origin_denied'}, 403);
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors});
    if (req.method !== 'POST') return json({error: 'method_denied'}, 405);
    if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers.get('content-type') || '')) return json({error: 'json_required'}, 415);
    if (req.headers.has('content-encoding')) return json({error: 'encoding_denied'}, 415);
    const time = now();
    if (time >= globalUntil) { globalUntil = time + 60000; globalCount = 0; }
    if (++globalCount > 120 || inFlight >= 8) return json({error: 'rate_limit'}, 429);
    inFlight++;
    const controller = new AbortController();
    const signal = AbortSignal.any([req.signal, controller.signal]);
    const timer = setTimeout(() => controller.abort(), 30000);
    let uid, acquired = false;
    try {
      const url = (env('SUPABASE_URL') || '').replace(/\/$/, '');
      const key = env('SUPABASE_ANON_KEY'); // server config, never caller apikey
      const groq = env('GROQ_API_KEY');
      if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url) || !key || !groq || !references.length) throw error(503, 'service_unavailable');
      uid = await authenticate(req, {url, key}, fetcher, signal);
      for (const [id, b] of buckets) if (b.until <= time && !b.busy) buckets.delete(id);
      const bucket = buckets.get(uid) || {count: 0, until: time + 60000, busy: false};
      if (bucket.busy || bucket.count >= 4 || (!buckets.has(uid) && buckets.size >= 2000)) throw error(429, 'rate_limit');
      bucket.count++; bucket.busy = true; buckets.set(uid, bucket); acquired = true;
      // Body read has a separate short deadline, also cancels a stalled stream.
      const input = await readJSON(req, limits.body, AbortSignal.any([signal, AbortSignal.timeout(5000)]));
      const descriptor = validateInput(input);
      const messages = buildMessages(input, descriptor, references);
      if (new TextEncoder().encode(JSON.stringify(messages)).length > 65536) throw error(503, 'service_unavailable');
      const providerSignal = AbortSignal.any([signal, AbortSignal.timeout(20000)]);
      const response = await fetcher('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST', signal: providerSignal, redirect: 'error',
        headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + groq},
        body: JSON.stringify({model: 'openai/gpt-oss-120b', temperature: 0.2, max_tokens: 4000,
          response_format: providerFormat(descriptor, references), messages})
      });
      if (!response.ok) {
        let category = 'other';
        try {
          const rejected = await readJSON(response, limits.provider, providerSignal);
          const message = typeof rejected?.error?.message === 'string' ? rejected.error.message : '';
          category = /not supported|not support/i.test(message) ? 'unsupported' : /schema/i.test(message) ? 'schema' : /rate.limit/i.test(message) ? 'rate_limit' : 'other';
          // Never log free-form provider errors (may echo prompt/schema/content).
        } catch {}
        try { diagnostic({event: 'guru_provider_rejected', status: response.status, category}); } catch {}
        throw error(502, 'provider_unavailable');
      }
      let output;
      const metadata = {stage: 'provider_json'};
      try {
        const data = await readJSON(response, limits.provider, providerSignal);
        const choice = data?.choices?.[0];
        metadata.stage = 'envelope';
        metadata.finish = ['stop', 'length', 'content_filter', 'tool_calls'].includes(choice?.finish_reason) ? choice.finish_reason : 'other';
        metadata.completionTokens = Number.isSafeInteger(data?.usage?.completion_tokens) ? data.usage.completion_tokens : null;
        metadata.contentBytes = typeof choice?.message?.content === 'string' ? new TextEncoder().encode(choice.message.content).length : null;
        if (choice?.finish_reason !== 'stop' || choice?.message?.refusal || choice?.message?.tool_calls
          || typeof choice?.message?.content !== 'string' || new TextEncoder().encode(choice.message.content).length > limits.output) throw Error();
        metadata.stage = 'content_json';
        const parsed = JSON.parse(choice.message.content);
        metadata.stage = 'validation';
        output = decodeProviderOutput(parsed, descriptor, references);
      } catch (cause) {
        // Only bounded server-defined codes/paths and numeric metadata; no content.
        try { diagnostic({event: 'guru_model_rejected', ...metadata, ...(cause instanceof ModerationError && cause.validation ? cause.validation : {})}); } catch {}
        throw error(502, 'invalid_model_output');
      }
      return json(output);
    } catch (e) {
      // Never log drafts, prompts, tokens, provider bodies or underlying error text.
      return json({error: signal.aborted ? 'request_timeout' : e instanceof ModerationError ? e.code : 'service_unavailable'},
        signal.aborted ? 504 : e instanceof ModerationError ? e.status : 503);
    } finally {
      clearTimeout(timer);
      controller.abort();
      if (acquired && buckets.has(uid)) buckets.get(uid).busy = false;
      inFlight--;
    }
  };
}
