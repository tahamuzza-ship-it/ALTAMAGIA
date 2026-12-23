import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  Researcher5xBotCircuito,
  parseTelegramCommand,
  detectSecrets,
  ORIGIN_LABEL,
} from "../src/lib/researcher5x_bot_circuito.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiServerDir = path.resolve(__dirname, "..");

function makeMockCircuito() {
  const synced = [];
  const transport = async (url, { method, body }) => {
    if (url.endsWith("/api/sync") && method === "POST") {
      const parsed = JSON.parse(body);
      synced.push(parsed[0]);
      return { ok: true, status: 200, json: { ok: true, synced: 1 } };
    }
    if (url.includes("/api/matriz") && method === "GET") {
      return { ok: true, status: 200, json: synced };
    }
    return { ok: false, status: 404, json: null };
  };
  const circuito = new Researcher5xBotCircuito({
    fichaPath: path.join(apiServerDir, "ficha_bot.json"),
    guardarrailesPath: path.join(apiServerDir, "GUARDARRAILES.md"),
    syncKey: "TEST_SYNC_KEY_LOCAL_12345",
    transport,
  });
  return { circuito, synced };
}

test("M178: parser reconoce los 5 comandos canonicos SGN con mencion", () => {
  for (const c of ["/estado", "/resumen", "/pendientes", "/reportar", "/mision"]) {
    assert.ok(parseTelegramCommand(c), c);
    assert.ok(parseTelegramCommand(`${c}@Resercher5x_bot`), `${c} con mencion`);
  }
  assert.equal(parseTelegramCommand("/resumen@OtroBot"), null);
});

test("M178: los 5 comandos canonicos responden, sincronizan 26 campos y no filtran secretos", async () => {
  const { circuito, synced } = makeMockCircuito();
  const fakeToken = "123456789:AAFakeSecretTokenValue1234567890XYZ";
  const commands = [
    ["/estado", "estado"],
    ["/resumen", "resumen"],
    ["/pendientes", "pendientes"],
    [`/reportar incidente ${fakeToken}`, "reportar"],
    ["/mision auditar sin ejecutar", "mision"],
  ];
  for (const [text, expected] of commands) {
    const res = await circuito.handleCommand(text, { fromId: 4242 });
    assert.ok(res, `sin respuesta para ${expected}`);
    assert.equal(res.ok, true, `${expected} ok`);
    assert.equal(res.cmd, expected);
    assert.equal(res.execution_authorized, false, `${expected} HITL`);
    assert.equal(res.token_leaked, false, `${expected} token_leaked`);
    assert.equal(detectSecrets(res.replyText), false, `${expected} reply limpio`);
    assert.ok(!res.replyText.includes(fakeToken), `${expected} sin token`);
    assert.ok(res.replyText.includes(ORIGIN_LABEL), `${expected} identidad`);
  }
  assert.equal(synced.length, commands.length, "cada comando sincroniza 1 asiento");
  for (const row of synced) {
    assert.equal(Object.keys(row).length, 26);
    assert.equal(row.sync_status, "EDGE_D1_OK");
    assert.equal(row.origin_worker, ORIGIN_LABEL);
  }
});

test("M178: /reportar sin texto devuelve uso y no falla", async () => {
  const { circuito, synced } = makeMockCircuito();
  const res = await circuito.handleCommand("/reportar");
  assert.equal(res.ok, false);
  assert.equal(res.token_leaked, false);
  assert.match(res.replyText, /Uso|\/reportar/);
  assert.equal(synced.length, 0);
});
