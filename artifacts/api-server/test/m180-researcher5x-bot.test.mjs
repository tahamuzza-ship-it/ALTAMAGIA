import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  Researcher5xBotCircuito,
  ORIGIN_LABEL,
  PANEL_LUBYANKA_URL,
  ALLOWED_SKILLS,
  HOP_NAMES,
  parseTelegramCommand,
  detectSecrets,
} from "../src/lib/researcher5x_bot_circuito.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiServerDir = path.resolve(__dirname, "..");

function makeMockCircuito() {
  const syncedPayloads = [];
  const edgeMockRows = [];
  const transport = async (url, { method, headers, body }) => {
    if (url.endsWith("/api/sync") && method === "POST") {
      assert.ok(headers["X-SGN-Sync-Key"], "Header X-SGN-Sync-Key obligatorio");
      const parsed = JSON.parse(body);
      assert.ok(Array.isArray(parsed) && parsed.length === 1);
      syncedPayloads.push({ url, headers, row: parsed[0] });
      edgeMockRows.unshift(parsed[0]);
      return { ok: true, status: 200, json: { ok: true, synced: 1 } };
    }
    if (url.includes("/api/matriz") && method === "GET") {
      return { ok: true, status: 200, json: edgeMockRows };
    }
    return { ok: false, status: 404, json: null };
  };

  const circuito = new Researcher5xBotCircuito({
    fichaPath: path.join(apiServerDir, "ficha_bot.json"),
    guardarrailesPath: path.join(apiServerDir, "GUARDARRAILES.md"),
    syncKey: "TEST_SYNC_KEY_LOCAL_12345",
    transport,
  });
  return { circuito, syncedPayloads };
}

function assertAsiento26CamposValido(row, expectedAccion) {
  const expectedKeys = [
    "task_id",
    "timestamp",
    "query_X",
    "intent_detected",
    "execution_stage",
    "router_decision",
    "error_flag",
    "data_state",
    "descripicion",
    "latency_ms",
    "enriched_context",
    "scenario_id",
    "raw_payload",
    "snippet",
    "response_text",
    "fecha",
    "response_agent",
    "response_type",
    "confidence",
    "Es_Ayer",
    "sync_status",
    "execution_depth",
    "event_hash",
    "origin_worker",
    "target_worker",
    "worker_chain",
  ];
  assert.equal(Object.keys(row).length, 26, "Asiento debe tener exactamente 26 campos");
  for (const k of expectedKeys) {
    assert.ok(Object.prototype.hasOwnProperty.call(row, k), `Falta campo ${k}`);
    assert.notEqual(row[k], null, `Campo ${k} no puede ser NULL`);
    assert.notEqual(row[k], undefined, `Campo ${k} no puede ser undefined`);
    assert.notEqual(String(row[k]).trim(), "", `Campo ${k} no puede ser vacio`);
  }
  assert.equal(row.origin_worker, ORIGIN_LABEL);
  assert.equal(row.response_agent, ORIGIN_LABEL);
  assert.equal(row.intent_detected, expectedAccion);
  assert.equal(row.sync_status, "EDGE_D1_OK");
  assert.equal(row.event_hash.length, 64);
}

test("1. Ficha M182 y GUARDARRAILES existen y cumplen prohibiciones", () => {
  const ficha = JSON.parse(fs.readFileSync(path.join(apiServerDir, "ficha_bot.json"), "utf8"));
  assert.equal(ficha.nombre_visible, ORIGIN_LABEL);
  assert.equal(ficha.execution_authorized, false);
  assert.equal(ficha.bd_local_cero_supabase, true);
  assert.equal(ficha.replicate_pago_prohibido, true);
  assert.equal(ficha.alibaba_cloud_prohibido, true);
  assert.deepEqual(ficha.skills_permitidas, ALLOWED_SKILLS);
  const guard = fs.readFileSync(path.join(apiServerDir, "GUARDARRAILES.md"), "utf8");
  assert.ok(guard.includes("Alibaba Cloud"));
  assert.ok(guard.includes("Supabase"));
});

test("2. Parser de comandos soporta 4 comandos y menciones @Resercher5x_bot", () => {
  assert.deepEqual(parseTelegramCommand("/estado"), { cmd: "estado", arg: "" });
  assert.deepEqual(parseTelegramCommand("/estado@Resercher5x_bot"), { cmd: "estado", arg: "" });
  assert.deepEqual(parseTelegramCommand("/consultar estado de PC2 Lubyanka"), {
    cmd: "consultar",
    arg: "estado de PC2 Lubyanka",
  });
  assert.deepEqual(parseTelegramCommand("/mision Investigar fuentes NotebookLM sin truncar"), {
    cmd: "mision",
    arg: "Investigar fuentes NotebookLM sin truncar",
  });
  assert.deepEqual(parseTelegramCommand("/trazas"), { cmd: "trazas", arg: "" });
  assert.equal(parseTelegramCommand("STATUS"), null);
  assert.equal(parseTelegramCommand("/estado@OtroBot"), null);
});

test("3. /estado devuelve ONLINE, Panel Lubyanka, 4 skills M182, sello SHA-256 y sync 26 campos", async () => {
  const { circuito, syncedPayloads } = makeMockCircuito();
  const res = await circuito.handleCommand("/estado", { fromId: 12345 });
  assert.equal(res.ok, true);
  assert.equal(res.execution_authorized, false);
  assert.equal(res.token_leaked, false);
  assert.ok(res.replyText.includes("ONLINE"));
  assert.ok(res.replyText.includes(PANEL_LUBYANKA_URL));
  for (const sk of ALLOWED_SKILLS) assert.ok(res.replyText.includes(sk));
  assert.equal(Object.keys(res.chain.hashes).length, 5);
  assert.deepEqual(Object.keys(res.chain.hashes), HOP_NAMES);
  assert.equal(syncedPayloads.length, 1);
  assertAsiento26CamposValido(syncedPayloads[0].row, "estado");
});

test("4. /consultar responde con identidad real sin Alibaba Cloud y sincroniza 26 campos", async () => {
  const { circuito, syncedPayloads } = makeMockCircuito();
  const res = await circuito.handleCommand("/consultar ¿Quien eres y como investigas en PC2?", { fromId: 12345 });
  assert.equal(res.ok, true);
  assert.equal(res.execution_authorized, false);
  assert.equal(res.token_leaked, false);
  assert.ok(res.replyText.includes(ORIGIN_LABEL));
  assert.ok(res.replyText.includes(PANEL_LUBYANKA_URL));
  assert.ok(!res.replyText.toLowerCase().includes("soy alibaba cloud"));
  assert.equal(syncedPayloads.length, 1);
  assertAsiento26CamposValido(syncedPayloads[0].row, "consultar");
});

test("5. /mision registra PENDIENTE_HITL (execution_authorized=false), texto completo sin truncar y 5 firmas", async () => {
  const { circuito, syncedPayloads } = makeMockCircuito();
  const longObjetivo =
    "Investigar arquitectura completa del Panel Lubyanka en PC2 (192.168.1.14), cruzar los cuadernos de NotebookLM a costo $0.00 y preparar informe de brechas con verificacion criptografica SHA-256 sin truncar absolutamente ninguna palabra de este objetivo extenso de prueba M180+M182 " +
    "BLOQUE_FINAL_COMPLETO_VERIFICADO_999";
  const res = await circuito.handleCommand(`/mision ${longObjetivo}`, { fromId: 12345 });
  assert.equal(res.ok, true);
  assert.equal(res.estado, "PENDIENTE_HITL");
  assert.equal(res.execution_authorized, false);
  assert.equal(res.hitl_required, true);
  assert.equal(res.token_leaked, false);
  assert.equal(res.objetivoCompleto, longObjetivo);
  assert.ok(res.replyText.includes("BLOQUE_FINAL_COMPLETO_VERIFICADO_999"));
  assert.equal(syncedPayloads[0].row.response_text, longObjetivo);
  assert.equal(syncedPayloads[0].row.router_decision, "PENDIENTE_HITL");
  assertAsiento26CamposValido(syncedPayloads[0].row, "mision");
});

test("6. /trazas consulta ultimas 5 trazas Edge + WAL local y sincroniza 26 campos", async () => {
  const { circuito, syncedPayloads } = makeMockCircuito();
  await circuito.handleCommand("/estado", { fromId: 1 });
  await circuito.handleCommand("/consultar prueba trazas", { fromId: 1 });
  await circuito.handleCommand("/mision objetivo trazas", { fromId: 1 });
  const res = await circuito.handleCommand("/trazas", { fromId: 1 });
  assert.equal(res.ok, true);
  assert.equal(res.token_leaked, false);
  assert.ok(res.trazas.length >= 3 && res.trazas.length <= 5);
  assert.ok(res.replyText.includes("Últimas"));
  assert.equal(syncedPayloads.length, 4);
  assertAsiento26CamposValido(syncedPayloads[3].row, "trazas");
});

test("7. Redaccion de secretos garantiza token_leaked=false incluso si el usuario pega un token", async () => {
  const { circuito } = makeMockCircuito();
  const fakeTok = "8039315487:AAFakeSecretTokenValue1234567890XYZ";
  const res = await circuito.handleCommand(`/consultar revisa ${fakeTok} y Bearer secret_abc123456789`, {
    fromId: 1,
  });
  assert.equal(res.token_leaked, false);
  assert.equal(detectSecrets(res.replyText), false);
  assert.ok(!res.replyText.includes(fakeTok));
  assert.ok(res.replyText.includes("[REDACTED]"));
});
