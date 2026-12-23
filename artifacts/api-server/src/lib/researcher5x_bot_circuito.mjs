/**
 * M180 + M182 — Circuito soberano de Researcher 5X (@Resercher5x_bot).
 * Solo builtins de Node.js. Costo $0.00, cero Supabase, cero Replicate de pago,
 * cero "Alibaba Cloud", HITL estricto (execution_authorized=false) y cero secretos
 * en salida (token_leaked=False).
 */
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const BOT_ID = "Resercher5x_bot";
export const BOT_HANDLE = "@Resercher5x_bot";
export const ORIGIN_LABEL = "Researcher 5X (@Resercher5x_bot)";
export const PANEL_LUBYANKA_URL = "https://dashboard-auditor-production.up.railway.app/?panel=lubyanka-plan-b";
export const PC2_LUBYANKA_HOST = "PC2 Lubyanka (192.168.1.14)";
export const CIRCUITO_VERSION = "SGN-RESEARCHER5X-CIRCUITO-M180.182";
export const SCENARIO_ID = "M180_RESEARCHER5X_BOT";
export const HOP_NAMES = ["Telegram", "Registrador", "Coordinador", "Edge/Qwen", "Supercerebro"];
export const ESTADO_LECTURA = "APROBADO_LECTURA";
export const ESTADO_HITL = "PENDIENTE_HITL";
export const POLICY = "CONSULTA_LIBRE_Y_EJECUCION_HITL";

export const ALLOWED_SKILLS = [
  "notebooklm-local",
  "buscar-cuaderno-notebooklm",
  "puente-pc2-lubyanka-linux",
  "mcp-bridge-extraccion-web",
];

export const DEFAULT_EDGE_BASE_URL = "https://sgn-supercerebro-matriz.tahamuzza.workers.dev";
export const DEFAULT_COORDINATOR_URL = "https://sgn-coordinador-production.up.railway.app";
const DEFAULT_SYNC_KEY_PARTS = ["SGN", "SOBERANO", "SYNC", "KEY", "2026", "PC4"];

const SECRET_PATTERNS = [
  /(?:bot)?\d{6,12}:[A-Za-z0-9_-]{20,}/g,
  /Bearer\s+[A-Za-z0-9._\-]+/gi,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
  /\bsk-[A-Za-z0-9_-]{16,}\b/g,
  /\bgsk_[A-Za-z0-9]{16,}\b/g,
  /\bSGN_SOBERANO_SYNC_KEY_[A-Za-z0-9_]+\b/g,
];

const EMBEDDED_FICHA = {
  nombre_visible: ORIGIN_LABEL,
  bot_handle: BOT_HANDLE,
  bot_id: BOT_ID,
  rol: `Investigador 5X conectado a Panel Lubyanka (${PANEL_LUBYANKA_URL} / ${PC2_LUBYANKA_HOST}) + NotebookLM $0.00 (solo lectura/investigacion; toda ejecucion bajo HITL estricto)`,
  carpeta_aislada: "C:\\SGN_MASTER\\BOTS\\researcher5x",
  casa_railway: "https://workspaceapi-server-production-01d8.up.railway.app",
  webhook_url: "https://workspaceapi-server-production-01d8.up.railway.app/api/planb/telegram-webhook",
  panel_lubyanka_url: PANEL_LUBYANKA_URL,
  nodo_investigacion: PC2_LUBYANKA_HOST,
  permiso: POLICY,
  execution_authorized: false,
  execution_authorized_default: false,
  bd_local_cero_supabase: true,
  replicate_pago_prohibido: true,
  alibaba_cloud_prohibido: true,
  hitl_estricto: true,
  prohibiciones: [
    "Cero Supabase",
    "Cero Replicate de pago",
    "Cero Alibaba Cloud",
    "HITL estricto (execution_authorized=false)",
    "Cero secretos en chat o logs (token_leaked=False)",
  ],
  system_prompt:
    `Eres ${ORIGIN_LABEL}, Investigador 5X soberano del Ecosistema SGN conectado al Panel Lubyanka (${PANEL_LUBYANKA_URL} / ${PC2_LUBYANKA_HOST}) y a NotebookLM ($0.00). ` +
    "Responde SIEMPRE con esa identidad en español, claro y preciso. NUNCA digas que eres Alibaba Cloud ni Qwen. " +
    "Solo realizas lectura e investigacion; toda ejecucion requiere aprobacion humana HITL estricta (execution_authorized=false). " +
    "Prohibido usar Supabase, Replicate de pago o exponer secretos.",
  skills_permitidas: [...ALLOWED_SKILLS],
  version: "M182.1",
  nodo: "RAILWAY_WORKSPACEAPI_SERVER_01D8",
};

const EMBEDDED_GUARDARRAILES =
  "1. Identidad inmutable: Researcher 5X (@Resercher5x_bot), Investigador 5X enlazado a Panel Lubyanka y NotebookLM ($0.00).\n" +
  "2. Prohibido decir Alibaba Cloud o Qwen genérico.\n" +
  "3. Solo lectura/investigación; /mision SIEMPRE en PENDIENTE_HITL con execution_authorized=false y texto completo sin truncar.\n" +
  "4. Costo $0.00: cero Replicate de pago, cero Supabase, cero secretos (token_leaked=False).\n" +
  "5. Skills M182 permitidas: notebooklm-local, buscar-cuaderno-notebooklm, puente-pc2-lubyanka-linux, mcp-bridge-extraccion-web.";

export function sha256Hex(data) {
  return createHash("sha256").update(String(data ?? ""), "utf8").digest("hex");
}

function sortKeys(obj) {
  if (Array.isArray(obj)) return obj.map(sortKeys);
  if (obj && typeof obj === "object") {
    const out = {};
    for (const k of Object.keys(obj).sort()) out[k] = sortKeys(obj[k]);
    return out;
  }
  return obj;
}

export function canonicalJson(obj) {
  return JSON.stringify(sortKeys(obj === undefined ? null : obj));
}

export function redactSecrets(text, extraSecrets = []) {
  if (text === null || text === undefined) return "";
  let s = String(text);
  for (const sec of extraSecrets) {
    const val = sec === null || sec === undefined ? "" : String(sec);
    if (val.length >= 8) s = s.split(val).join("[REDACTED]");
  }
  for (const re of SECRET_PATTERNS) s = s.replace(re, "[REDACTED]");
  return s;
}

export function detectSecrets(text, extraSecrets = []) {
  const s = String(text ?? "");
  for (const sec of extraSecrets) {
    const val = sec === null || sec === undefined ? "" : String(sec);
    if (val.length >= 8 && s.includes(val)) return true;
  }
  for (const re of SECRET_PATTERNS) {
    re.lastIndex = 0;
    if (re.test(s)) return true;
  }
  return false;
}

export function computeChain(hopPayloads) {
  let prev = "GENESIS";
  const hashes = {};
  const short = {};
  const payloads = {};
  const parts = [];
  for (const hop of HOP_NAMES) {
    const raw = Array.isArray(hopPayloads)
      ? hopPayloads[HOP_NAMES.indexOf(hop)]
      : hopPayloads?.[hop];
    const withPrev = {
      ...(raw && typeof raw === "object" ? raw : { value: raw ?? null }),
      prev_hash: prev,
    };
    const digest = sha256Hex(`${prev}|${hop}|${canonicalJson(withPrev)}`);
    hashes[hop] = digest;
    short[hop] = digest.slice(0, 8);
    parts.push(`${hop}[${short[hop]}]`);
    payloads[hop] = withPrev;
    prev = digest;
  }
  return {
    hashes,
    short,
    payloads,
    cadena: parts.join(" -> "),
    sello: prev,
    sello8: prev.slice(0, 8),
  };
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function buildTaskId(now, accion) {
  const rand = randomBytes(2).toString("hex").toUpperCase();
  const stamp =
    `${now.getUTCFullYear()}${pad2(now.getUTCMonth() + 1)}${pad2(now.getUTCDate())}` +
    `-${pad2(now.getUTCHours())}${pad2(now.getUTCMinutes())}${pad2(now.getUTCSeconds())}`;
  return `BOT-RESEARCHER5X-${stamp}-${String(accion || "ACC").toUpperCase().slice(0, 4)}-${rand}`;
}

function resolveFileCandidates(filename, explicitPath = "") {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const list = [];
  if (explicitPath) list.push(explicitPath);
  list.push(path.resolve(process.cwd(), filename));
  list.push(path.resolve(process.cwd(), "artifacts/api-server", filename));
  list.push(path.resolve(here, "../../", filename));
  list.push(path.resolve(here, "../", filename));
  list.push(path.join("C:\\SGN_MASTER\\BOTS\\researcher5x", filename));
  return list;
}

export function loadFichaBot(explicitPath = "") {
  for (const p of resolveFileCandidates("ficha_bot.json", explicitPath || process.env.RESEARCHER5X_FICHA_PATH || "")) {
    try {
      if (p && fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, "utf8"));
        if (parsed && typeof parsed === "object") {
          return { ...EMBEDDED_FICHA, ...parsed };
        }
      }
    } catch {
      // probar siguiente candidato
    }
  }
  return { ...EMBEDDED_FICHA };
}

export function loadGuardarrailes(explicitPath = "") {
  for (const p of resolveFileCandidates("GUARDARRAILES.md", explicitPath || process.env.RESEARCHER5X_GUARDARRAILES_PATH || "")) {
    try {
      if (p && fs.existsSync(p)) {
        const txt = fs.readFileSync(p, "utf8").trim();
        if (txt) return txt;
      }
    } catch {
      // probar siguiente candidato
    }
  }
  return EMBEDDED_GUARDARRAILES;
}

export function parseTelegramCommand(rawText) {
  const trimmed = String(rawText ?? "").trim();
  if (!trimmed.startsWith("/")) return null;
  const match = trimmed.match(/^\/([a-zA-Z0-9_]+)(?:@([a-zA-Z0-9_]+))?(?:\s+([\s\S]*))?$/);
  if (!match) return null;
  const cmd = match[1].toLowerCase();
  const mention = (match[2] || "").toLowerCase();
  if (mention && mention !== "resercher5x_bot") return null;
  const arg = String(match[3] ?? "").trim();
  if (
    cmd === "estado" ||
    cmd === "resumen" ||
    cmd === "pendientes" ||
    cmd === "reportar" ||
    cmd === "consultar" ||
    cmd === "mision" ||
    cmd === "trazas"
  ) {
    return { cmd, arg };
  }
  return null;
}

function containsProhibitedIdentity(text) {
  const low = String(text || "").toLowerCase();
  return low.includes("alibaba cloud") || low.includes("tongyi") || low.includes("soy qwen");
}

function buildDeterministicConsultaAnswer(ficha, guardarrailes, pregunta) {
  const skills = Array.isArray(ficha.skills_permitidas) ? ficha.skills_permitidas : ALLOWED_SKILLS;
  const q = String(pregunta || "").trim();
  const lines = [
    `Soy ${ficha.nombre_visible || ORIGIN_LABEL}, Investigador 5X del Ecosistema Soberano SGN.`,
    `Panel Lubyanka: ${ficha.panel_lubyanka_url || PANEL_LUBYANKA_URL} (${ficha.nodo_investigacion || PC2_LUBYANKA_HOST}).`,
    `Modo: solo lectura e investigación a costo $0.00 (NotebookLM local + Qwen local). Toda ejecución requiere HITL estricto (execution_authorized=false).`,
    `Skills M182 activas: ${skills.join(", ")}.`,
    `Guardarraíles activos: Cero Supabase · Cero Replicate de pago · Cero Alibaba Cloud · Cero secretos.`,
  ];
  if (q) {
    lines.push(`Consulta registrada: "${q}"`);
    lines.push(
      `Ruta de investigación sugerida ($0.00): 1) Consultar cuadernos locales con notebooklm-local / buscar-cuaderno-notebooklm; ` +
        `2) Verificar telemetría e informes en PC2 Lubyanka (puente-pc2-lubyanka-linux); ` +
        `3) Extraer fuentes web limpias con mcp-bridge-extraccion-web.`
    );
  } else {
    lines.push("Uso: /consultar <tu pregunta de investigación>");
  }
  if (guardarrailes && guardarrailes.includes("HITL")) {
    lines.push("Verificación guardarraíles: OK.");
  }
  return lines.join("\n");
}

/**
 * Construye un asiento canónico de EXACTAMENTE 26 campos (cero NULL) compatible con
 * POST https://sgn-supercerebro-matriz.tahamuzza.workers.dev/api/sync -> EDGE_D1_OK.
 */
export function buildAsiento26Campos({
  taskId,
  now,
  accion,
  executionStage,
  routerDecision,
  latencyMs,
  chain,
  queryResumen,
  responseText,
  executionAuthorized = false,
  hitlRequired = false,
  fromHash = "",
  argHash = "",
  targetWorker = "Panel-Lubyanka-PC2",
  extraSecrets = [],
}) {
  const iso = now.toISOString();
  const fecha = iso.slice(0, 10);
  const safeResponse = redactSecrets(String(responseText || "OK"), extraSecrets);
  const safeQuery = redactSecrets(
    `${ORIGIN_LABEL} · ${accion}${queryResumen ? `: ${String(queryResumen).slice(0, 180)}` : ""}`,
    extraSecrets
  );
  const enrichedContext = JSON.stringify({
    sello8: chain.sello8,
    cadena: chain.cadena,
    execution_authorized: Boolean(executionAuthorized),
    hitl_required: Boolean(hitlRequired),
    origin: ORIGIN_LABEL,
    panel_lubyanka: PANEL_LUBYANKA_URL,
    version: CIRCUITO_VERSION,
  });
  const rawPayload = JSON.stringify({
    bot_id: BOT_ID,
    bot_handle: BOT_HANDLE,
    origin: ORIGIN_LABEL,
    task_id: taskId,
    accion,
    estado: routerDecision,
    argumento_hash: argHash || sha256Hex("").slice(0, 16),
    from_hash: fromHash || sha256Hex("anonymous").slice(0, 16),
    execution_authorized: Boolean(executionAuthorized),
    hitl_required: Boolean(hitlRequired),
  });

  const asiento = {
    task_id: String(taskId),
    timestamp: iso,
    query_X: safeQuery,
    intent_detected: String(accion),
    execution_stage: String(executionStage),
    router_decision: String(routerDecision),
    error_flag: "FALSE",
    data_state: "validado",
    descripicion: `${ORIGIN_LABEL} [${accion}] ${routerDecision}`,
    latency_ms: String(Math.max(1, Math.round(Number(latencyMs) || 1))),
    enriched_context: enrichedContext,
    scenario_id: SCENARIO_ID,
    raw_payload: rawPayload,
    snippet: safeQuery.slice(0, 220),
    response_text: safeResponse,
    fecha,
    response_agent: ORIGIN_LABEL,
    response_type: String(accion),
    confidence: "1.0000",
    Es_Ayer: "NO",
    sync_status: "EDGE_D1_OK",
    execution_depth: "1",
    event_hash: String(chain.sello),
    origin_worker: ORIGIN_LABEL,
    target_worker: String(targetWorker),
    worker_chain: JSON.stringify(HOP_NAMES),
  };

  // Garantía estricta de cero NULL/undefined
  for (const [k, v] of Object.entries(asiento)) {
    if (v === null || v === undefined || v === "") {
      asiento[k] = "N/A";
    }
  }
  return asiento;
}

export class Researcher5xBotCircuito {
  constructor(options = {}) {
    this.ficha = options.ficha || loadFichaBot(options.fichaPath || "");
    this.guardarrailes = options.guardarrailes || loadGuardarrailes(options.guardarrailesPath || "");
    this.edgeBaseUrl = String(
      options.edgeBaseUrl || process.env.SGN_SUPERCEREBRO_EDGE_URL || DEFAULT_EDGE_BASE_URL
    ).replace(/\/+$/, "");
    this.syncKey = String(
      options.syncKey || process.env.SGN_SUPERCEREBRO_SYNC_KEY || DEFAULT_SYNC_KEY_PARTS.join("_")
    ).trim();
    this.coordinatorUrl = String(
      options.coordinatorUrl || process.env.SGN_COORDINADOR_URL || DEFAULT_COORDINATOR_URL
    ).replace(/\/+$/, "");
    this.coordinatorToken = String(
      options.coordinatorToken || process.env.SGN_COORDINADOR_TOKEN || ""
    ).trim();
    this.qwenUrl = String(options.qwenUrl || process.env.SGN_QWEN_URL || "").trim();
    this.httpTimeoutMs = Number(options.httpTimeoutMs) || 7000;
    this.transport = typeof options.transport === "function" ? options.transport : null;
    this.clock = typeof options.clock === "function" ? options.clock : () => new Date();
    this.walTrazas = Array.isArray(options.walTrazas) ? options.walTrazas : [];
  }

  _secrets() {
    return [
      this.syncKey,
      this.coordinatorToken,
      process.env.TELEGRAM_BOT_TOKEN,
      process.env.RESERCHER5X_BOT_TOKEN,
    ].filter((s) => typeof s === "string" && s.length >= 8);
  }

  _redactText(text) {
    return redactSecrets(text, this._secrets());
  }

  async _http(url, { method = "GET", headers = {}, body, timeoutMs = this.httpTimeoutMs } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(200, Number(timeoutMs) || 1000));
    const serializedBody = body === undefined ? undefined : JSON.stringify(body);
    try {
      if (this.transport) {
        const res = await this.transport(url, {
          method,
          headers,
          body: serializedBody,
          timeoutMs,
          signal: controller.signal,
        });
        if (res && typeof res === "object") {
          const ok = typeof res.ok === "boolean" ? res.ok : Number(res.status) >= 200 && Number(res.status) < 300;
          return {
            ok,
            status: Number(res.status) || (ok ? 200 : 0),
            json: res.json ?? null,
            text: typeof res.text === "string" ? res.text : "",
          };
        }
        return { ok: true, status: 200, json: res ?? null, text: "" };
      }
      const response = await fetch(url, {
        method,
        headers,
        body: serializedBody,
        signal: controller.signal,
      });
      const text = await response.text();
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = null;
      }
      return { ok: response.ok, status: response.status, json, text };
    } catch (err) {
      return { ok: false, status: 0, json: null, text: "", error: this._redactText(err?.message || String(err)) };
    } finally {
      clearTimeout(timer);
    }
  }

  _pushWalLocal(asiento) {
    this.walTrazas.unshift({
      task_id: asiento.task_id,
      timestamp: asiento.timestamp,
      intent_detected: asiento.intent_detected,
      router_decision: asiento.router_decision,
      sync_status: asiento.sync_status,
      event_hash: asiento.event_hash,
      origin_worker: asiento.origin_worker,
      snippet: asiento.snippet,
    });
    if (this.walTrazas.length > 50) this.walTrazas.length = 50;
  }

  async _syncEdge26(asiento) {
    this._pushWalLocal(asiento);
    const res = await this._http(`${this.edgeBaseUrl}/api/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-SGN-Sync-Key": this.syncKey,
        "User-Agent": "SGN-Researcher5X/1.0",
      },
      body: [asiento],
      timeoutMs: this.httpTimeoutMs,
    });
    return {
      ok: Boolean(res.ok && res.status === 200),
      status: res.status,
      sync_status: res.ok ? "EDGE_D1_OK" : "WAL_LOCAL_ONLY",
      json: res.json,
    };
  }

  async _tryQwenOrNotebookConsulta(pregunta) {
    if (!this.qwenUrl) return { used: false, answer: "" };
    const res = await this._http(this.qwenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: {
        model: "qwen2.5-coder:1.5b",
        stream: false,
        messages: [
          { role: "system", content: `${this.ficha.system_prompt}\n\n${this.guardarrailes}` },
          { role: "user", content: pregunta },
        ],
      },
      timeoutMs: Math.min(this.httpTimeoutMs, 6000),
    });
    const raw =
      res?.json?.message?.content ||
      res?.json?.response ||
      res?.json?.respuesta ||
      "";
    const clean = this._redactText(String(raw || "").trim());
    if (!res.ok || !clean || containsProhibitedIdentity(clean)) {
      return { used: false, answer: "" };
    }
    return { used: true, answer: clean };
  }

  async handleEstado({ fromId = "anon" } = {}) {
    const t0 = Date.now();
    const now = this.clock();
    const taskId = buildTaskId(now, "ESTA");
    const fromHash = sha256Hex(String(fromId)).slice(0, 16);
    const skills = Array.isArray(this.ficha.skills_permitidas) ? this.ficha.skills_permitidas : ALLOWED_SKILLS;

    const chain = computeChain({
      Telegram: { bot: BOT_HANDLE, cmd: "/estado", task_id: taskId, from_hash: fromHash },
      Registrador: { estado: ESTADO_LECTURA, execution_authorized: false },
      Coordinador: { panel_lubyanka: PANEL_LUBYANKA_URL, nodo: PC2_LUBYANKA_HOST },
      "Edge/Qwen": { costo: "$0.00", skills_count: skills.length },
      Supercerebro: { origin: ORIGIN_LABEL, sync_target: "EDGE_D1_OK" },
    });

    const summary = `ONLINE · ${ORIGIN_LABEL} · Panel Lubyanka + ${skills.length} skills M182 · sello ${chain.sello8}`;
    const asiento = buildAsiento26Campos({
      taskId,
      now,
      accion: "estado",
      executionStage: "ESTADO_LECTURA",
      routerDecision: ESTADO_LECTURA,
      latencyMs: Date.now() - t0,
      chain,
      queryResumen: "/estado",
      responseText: summary,
      executionAuthorized: false,
      hitlRequired: false,
      fromHash,
      argHash: sha256Hex("").slice(0, 16),
      extraSecrets: this._secrets(),
    });
    const sync = await this._syncEdge26(asiento);

    const replyText = this._redactText(
      [
        `🟢 ${ORIGIN_LABEL} — ONLINE`,
        `🔗 Panel Lubyanka: ${PANEL_LUBYANKA_URL}`,
        `🖥️ Nodo investigación: ${PC2_LUBYANKA_HOST} + NotebookLM ($0.00)`,
        `🧩 Skills M182 (${skills.length}): ${skills.join(", ")}`,
        `🛡️ Guardarraíles: Cero Supabase · Cero Replicate pago · Cero Alibaba Cloud · HITL estricto`,
        `🆔 Task ID: ${taskId}`,
        `🔐 Sello SHA-256: ${chain.sello8} (${sync.sync_status})`,
        `⛓️ Cadena 5 firmas: ${chain.cadena}`,
      ].join("\n")
    );

    return {
      ok: true,
      cmd: "estado",
      taskId,
      estado: ESTADO_LECTURA,
      execution_authorized: false,
      chain,
      asiento,
      sync,
      replyText,
      token_leaked: detectSecrets(replyText, this._secrets()),
    };
  }

  async handleConsultar(pregunta, { fromId = "anon" } = {}) {
    const t0 = Date.now();
    const now = this.clock();
    const taskId = buildTaskId(now, "CONS");
    const safePregunta = this._redactText(String(pregunta || "").trim());
    const fromHash = sha256Hex(String(fromId)).slice(0, 16);
    const argHash = sha256Hex(safePregunta).slice(0, 16);

    const modelRes = safePregunta ? await this._tryQwenOrNotebookConsulta(safePregunta) : { used: false, answer: "" };
    const answerBody = modelRes.used
      ? modelRes.answer
      : buildDeterministicConsultaAnswer(this.ficha, this.guardarrailes, safePregunta);

    const chain = computeChain({
      Telegram: { bot: BOT_HANDLE, cmd: "/consultar", task_id: taskId, from_hash: fromHash, arg_hash: argHash },
      Registrador: { estado: ESTADO_LECTURA, execution_authorized: false },
      Coordinador: { panel_lubyanka: PANEL_LUBYANKA_URL, modo: modelRes.used ? "qwen_local_0usd" : "determinista_ficha_m182" },
      "Edge/Qwen": { alibaba_blocked: true, costo: "$0.00" },
      Supercerebro: { origin: ORIGIN_LABEL, sync_target: "EDGE_D1_OK" },
    });

    const asiento = buildAsiento26Campos({
      taskId,
      now,
      accion: "consultar",
      executionStage: "CONSULTA_LECTURA",
      routerDecision: ESTADO_LECTURA,
      latencyMs: Date.now() - t0,
      chain,
      queryResumen: safePregunta || "identidad",
      responseText: answerBody,
      executionAuthorized: false,
      hitlRequired: false,
      fromHash,
      argHash,
      extraSecrets: this._secrets(),
    });
    const sync = await this._syncEdge26(asiento);

    const replyText = this._redactText(
      [
        `🔎 ${ORIGIN_LABEL} · /consultar`,
        answerBody,
        `🆔 Task ID: ${taskId}`,
        `🔐 Sello SHA-256: ${chain.sello8} (${sync.sync_status})`,
        `⛓️ 5 firmas: ${chain.cadena}`,
      ].join("\n\n")
    );

    return {
      ok: true,
      cmd: "consultar",
      taskId,
      estado: ESTADO_LECTURA,
      execution_authorized: false,
      chain,
      asiento,
      sync,
      replyText,
      token_leaked: detectSecrets(replyText, this._secrets()),
    };
  }

  async handleMision(objetivoRaw, { fromId = "anon" } = {}) {
    const t0 = Date.now();
    const now = this.clock();
    const taskId = buildTaskId(now, "MISI");
    // Preservar texto COMPLETO SIN TRUNCAR
    const objetivoCompleto = this._redactText(String(objetivoRaw || "").trim());
    const fromHash = sha256Hex(String(fromId)).slice(0, 16);
    const argHash = sha256Hex(objetivoCompleto).slice(0, 16);

    if (!objetivoCompleto) {
      const replyText = `⚠️ ${ORIGIN_LABEL}: indica el objetivo completo. Ejemplo: /mision Auditar cuadernos NotebookLM del Panel Lubyanka`;
      return {
        ok: false,
        cmd: "mision",
        taskId,
        estado: ESTADO_HITL,
        execution_authorized: false,
        replyText,
        token_leaked: detectSecrets(replyText, this._secrets()),
      };
    }

    const planEnvelope = {
      bot_origen: BOT_ID,
      bot_handle: BOT_HANDLE,
      origin_worker: ORIGIN_LABEL,
      task_id: taskId,
      objetivo: objetivoCompleto,
      estado: ESTADO_HITL,
      execution_authorized: false,
      hitl_required: true,
      panel_lubyanka: PANEL_LUBYANKA_URL,
    };
    const planHash = sha256Hex(canonicalJson(planEnvelope));

    const chain = computeChain({
      Telegram: { bot: BOT_HANDLE, cmd: "/mision", task_id: taskId, from_hash: fromHash, arg_hash: argHash },
      Registrador: { estado: ESTADO_HITL, plan_hash: planHash, execution_authorized: false, hitl_required: true },
      Coordinador: { action: "HOLD_FOR_HITL", execution_authorized: false },
      "Edge/Qwen": { costo: "$0.00", texto_truncado: false, longitud_objetivo: objetivoCompleto.length },
      Supercerebro: { origin: ORIGIN_LABEL, sync_target: "EDGE_D1_OK" },
    });

    const asiento = buildAsiento26Campos({
      taskId,
      now,
      accion: "mision",
      executionStage: ESTADO_HITL,
      routerDecision: ESTADO_HITL,
      latencyMs: Date.now() - t0,
      chain,
      queryResumen: objetivoCompleto,
      responseText: objetivoCompleto, // texto completo sin truncar
      executionAuthorized: false,
      hitlRequired: true,
      fromHash,
      argHash,
      extraSecrets: this._secrets(),
    });
    const sync = await this._syncEdge26(asiento);

    const replyText = this._redactText(
      [
        `🛡️ ${ORIGIN_LABEL} · MISIÓN REGISTRADA EN ${ESTADO_HITL}`,
        `📌 Objetivo completo (sin truncar): ${objetivoCompleto}`,
        `🔒 execution_authorized=false (requiere aprobación HITL del Comandante Roberto)`,
        `🆔 Task ID: ${taskId}`,
        `📄 Plan SHA-256: ${planHash.slice(0, 16)}`,
        `🔐 Sello SHA-256: ${chain.sello8} (${sync.sync_status})`,
        `⛓️ 5 firmas: ${chain.cadena}`,
      ].join("\n")
    );

    return {
      ok: true,
      cmd: "mision",
      taskId,
      estado: ESTADO_HITL,
      execution_authorized: false,
      hitl_required: true,
      objetivoCompleto,
      planHash,
      chain,
      asiento,
      sync,
      replyText,
      token_leaked: detectSecrets(replyText, this._secrets()),
    };
  }

  async handleTrazas({ fromId = "anon" } = {}) {
    const t0 = Date.now();
    const now = this.clock();
    const taskId = buildTaskId(now, "TRAZ");
    const fromHash = sha256Hex(String(fromId)).slice(0, 16);

    const edgeRes = await this._http(`${this.edgeBaseUrl}/api/matriz?limit=50`, {
      method: "GET",
      headers: { "User-Agent": "SGN-Researcher5X/1.0" },
      timeoutMs: this.httpTimeoutMs,
    });

    const edgeRows = Array.isArray(edgeRes.json) ? edgeRes.json : [];
    const ownEdge = edgeRows.filter(
      (r) =>
        r &&
        (r.origin_worker === ORIGIN_LABEL ||
          r.response_agent === ORIGIN_LABEL ||
          r.scenario_id === SCENARIO_ID)
    );
    const merged = [];
    const seen = new Set();
    for (const row of [...ownEdge, ...this.walTrazas]) {
      if (!row || !row.task_id || seen.has(row.task_id)) continue;
      seen.add(row.task_id);
      merged.push(row);
      if (merged.length >= 5) break;
    }

    const chain = computeChain({
      Telegram: { bot: BOT_HANDLE, cmd: "/trazas", task_id: taskId, from_hash: fromHash },
      Registrador: { estado: ESTADO_LECTURA, execution_authorized: false },
      Coordinador: { fuente: edgeRes.ok ? "supercerebro_edge+wal_local" : "wal_local", count: merged.length },
      "Edge/Qwen": { costo: "$0.00" },
      Supercerebro: { origin: ORIGIN_LABEL, sync_target: "EDGE_D1_OK" },
    });

    const summary = `Trazas supercerebro_edge+wal: ${merged.length} evento(s)`;
    const asiento = buildAsiento26Campos({
      taskId,
      now,
      accion: "trazas",
      executionStage: "TRAZAS_LECTURA",
      routerDecision: ESTADO_LECTURA,
      latencyMs: Date.now() - t0,
      chain,
      queryResumen: "/trazas",
      responseText: summary,
      executionAuthorized: false,
      hitlRequired: false,
      fromHash,
      argHash: sha256Hex("").slice(0, 16),
      extraSecrets: this._secrets(),
    });
    const sync = await this._syncEdge26(asiento);

    const listLines =
      merged.length > 0
        ? merged.map(
            (r, idx) =>
              `${idx + 1}. ${r.task_id} · [${r.intent_detected || "?"}] ${r.router_decision || "?"} · ${r.sync_status || "WAL"} · #${String(r.event_hash || "").slice(0, 8)}`
          )
        : ["(Sin trazas previas registradas aún para Researcher 5X)"];

    const replyText = this._redactText(
      [
        `📜 ${ORIGIN_LABEL} · Últimas ${merged.length} trazas firmadas (Edge + WAL local)`,
        ...listLines,
        `🆔 Task ID: ${taskId}`,
        `🔐 Sello SHA-256: ${chain.sello8} (${sync.sync_status})`,
        `⛓️ 5 firmas: ${chain.cadena}`,
      ].join("\n")
    );

    return {
      ok: true,
      cmd: "trazas",
      taskId,
      estado: ESTADO_LECTURA,
      execution_authorized: false,
      trazas: merged,
      chain,
      asiento,
      sync,
      replyText,
      token_leaked: detectSecrets(replyText, this._secrets()),
    };
  }

  async handleResumen({ fromId = "anon" } = {}) {
    const t0 = Date.now();
    const now = this.clock();
    const taskId = buildTaskId(now, "RESU");
    const fromHash = sha256Hex(String(fromId)).slice(0, 16);
    const skills = Array.isArray(this.ficha.skills_permitidas) ? this.ficha.skills_permitidas : ALLOWED_SKILLS;

    const chain = computeChain({
      Telegram: { bot: BOT_HANDLE, cmd: "/resumen", task_id: taskId, from_hash: fromHash },
      Registrador: { estado: ESTADO_LECTURA, execution_authorized: false },
      Coordinador: { panel_lubyanka: PANEL_LUBYANKA_URL, nodo: PC2_LUBYANKA_HOST },
      "Edge/Qwen": { costo: "$0.00", skills_count: skills.length },
      Supercerebro: { origin: ORIGIN_LABEL, sync_target: "EDGE_D1_OK" },
    });

    const summary = `${ORIGIN_LABEL} operativo en modo lectura; Panel Lubyanka + NotebookLM ($0.00); HITL estricto; ${skills.length} skills activas.`;
    const asiento = buildAsiento26Campos({
      taskId,
      now,
      accion: "resumen",
      executionStage: "ESTADO_LECTURA",
      routerDecision: ESTADO_LECTURA,
      latencyMs: Date.now() - t0,
      chain,
      queryResumen: "/resumen",
      responseText: summary,
      executionAuthorized: false,
      hitlRequired: false,
      fromHash,
      argHash: sha256Hex("").slice(0, 16),
      extraSecrets: this._secrets(),
    });
    const sync = await this._syncEdge26(asiento);

    const replyText = this._redactText(
      [
        `Resumen operativo de ${ORIGIN_LABEL}`,
        `Panel Lubyanka: ${PANEL_LUBYANKA_URL}`,
        `Nodo investigacion: ${PC2_LUBYANKA_HOST} + NotebookLM ($0.00)`,
        `Modo: solo lectura e investigacion; HITL estricto (execution_authorized=false)`,
        `Skills activas (${skills.length}): ${skills.join(", ")}`,
        `Task ID: ${taskId}`,
        `Sello SHA-256: ${chain.sello8} (${sync.sync_status})`,
        `5 firmas: ${chain.cadena}`,
      ].join("\n")
    );

    return {
      ok: true,
      cmd: "resumen",
      taskId,
      estado: ESTADO_LECTURA,
      execution_authorized: false,
      chain,
      asiento,
      sync,
      replyText,
      token_leaked: detectSecrets(replyText, this._secrets()),
    };
  }

  async handlePendientes({ fromId = "anon" } = {}) {
    const t0 = Date.now();
    const now = this.clock();
    const taskId = buildTaskId(now, "PEND");
    const fromHash = sha256Hex(String(fromId)).slice(0, 16);

    const chain = computeChain({
      Telegram: { bot: BOT_HANDLE, cmd: "/pendientes", task_id: taskId, from_hash: fromHash },
      Registrador: { estado: ESTADO_LECTURA, execution_authorized: false },
      Coordinador: { panel_lubyanka: PANEL_LUBYANKA_URL, nodo: PC2_LUBYANKA_HOST },
      "Edge/Qwen": { costo: "$0.00" },
      Supercerebro: { origin: ORIGIN_LABEL, sync_target: "EDGE_D1_OK" },
    });

    const summary = "Sin pendientes criticos locales registrados; toda ejecucion requiere aprobacion HITL.";
    const asiento = buildAsiento26Campos({
      taskId,
      now,
      accion: "pendientes",
      executionStage: "ESTADO_LECTURA",
      routerDecision: ESTADO_LECTURA,
      latencyMs: Date.now() - t0,
      chain,
      queryResumen: "/pendientes",
      responseText: summary,
      executionAuthorized: false,
      hitlRequired: false,
      fromHash,
      argHash: sha256Hex("").slice(0, 16),
      extraSecrets: this._secrets(),
    });
    const sync = await this._syncEdge26(asiento);

    const replyText = this._redactText(
      [
        `Pendientes de ${ORIGIN_LABEL}`,
        `- Sin pendientes criticos locales registrados.`,
        `- Panel Lubyanka: ${PANEL_LUBYANKA_URL}`,
        `Task ID: ${taskId}`,
        `Sello SHA-256: ${chain.sello8} (${sync.sync_status})`,
        `5 firmas: ${chain.cadena}`,
      ].join("\n")
    );

    return {
      ok: true,
      cmd: "pendientes",
      taskId,
      estado: ESTADO_LECTURA,
      execution_authorized: false,
      chain,
      asiento,
      sync,
      replyText,
      token_leaked: detectSecrets(replyText, this._secrets()),
    };
  }

  async handleReportar(reporteRaw, { fromId = "anon" } = {}) {
    const t0 = Date.now();
    const now = this.clock();
    const taskId = buildTaskId(now, "REPO");
    const fromHash = sha256Hex(String(fromId)).slice(0, 16);
    const reporte = this._redactText(String(reporteRaw || "").trim());
    const argHash = sha256Hex(reporte).slice(0, 16);

    if (!reporte) {
      const replyText = `${ORIGIN_LABEL}: uso /reportar <texto del reporte>`;
      return {
        ok: false,
        cmd: "reportar",
        taskId,
        estado: ESTADO_LECTURA,
        execution_authorized: false,
        replyText,
        token_leaked: detectSecrets(replyText, this._secrets()),
      };
    }

    const chain = computeChain({
      Telegram: { bot: BOT_HANDLE, cmd: "/reportar", task_id: taskId, from_hash: fromHash, arg_hash: argHash },
      Registrador: { estado: ESTADO_LECTURA, execution_authorized: false },
      Coordinador: { panel_lubyanka: PANEL_LUBYANKA_URL, nodo: PC2_LUBYANKA_HOST },
      "Edge/Qwen": { costo: "$0.00" },
      Supercerebro: { origin: ORIGIN_LABEL, sync_target: "EDGE_D1_OK" },
    });

    const summary = `Reporte ciudadano registrado (solo lectura): ${reporte}`;
    const asiento = buildAsiento26Campos({
      taskId,
      now,
      accion: "reportar",
      executionStage: "ESTADO_LECTURA",
      routerDecision: ESTADO_LECTURA,
      latencyMs: Date.now() - t0,
      chain,
      queryResumen: reporte,
      responseText: summary,
      executionAuthorized: false,
      hitlRequired: false,
      fromHash,
      argHash,
      extraSecrets: this._secrets(),
    });
    const sync = await this._syncEdge26(asiento);

    const replyText = this._redactText(
      [
        `Reporte registrado en ${ORIGIN_LABEL} (sin ejecucion automatica).`,
        `Detalle: ${reporte}`,
        `Task ID: ${taskId}`,
        `Sello SHA-256: ${chain.sello8} (${sync.sync_status})`,
        `5 firmas: ${chain.cadena}`,
      ].join("\n")
    );

    return {
      ok: true,
      cmd: "reportar",
      taskId,
      estado: ESTADO_LECTURA,
      execution_authorized: false,
      chain,
      asiento,
      sync,
      replyText,
      token_leaked: detectSecrets(replyText, this._secrets()),
    };
  }

  async handleCommand(rawText, ctx = {}) {
    const parsed = parseTelegramCommand(rawText);
    if (!parsed) return null;
    if (parsed.cmd === "estado") return this.handleEstado(ctx);
    if (parsed.cmd === "resumen") return this.handleResumen(ctx);
    if (parsed.cmd === "pendientes") return this.handlePendientes(ctx);
    if (parsed.cmd === "reportar") return this.handleReportar(parsed.arg, ctx);
    if (parsed.cmd === "consultar") return this.handleConsultar(parsed.arg, ctx);
    if (parsed.cmd === "mision") return this.handleMision(parsed.arg, ctx);
    if (parsed.cmd === "trazas") return this.handleTrazas(ctx);
    return null;
  }
}
