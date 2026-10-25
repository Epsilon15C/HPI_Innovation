import { test } from "node:test";
import assert from "node:assert/strict";
import { demoState } from "../src/shared/demo.js";
import {
  workOrderOverview,
  requestActivity,
} from "../src/shared/visibility.js";
const now = "2026-10-25T15:00:00.000Z";
test("R39 busca responsable/cliente sin acentos y conserva conteos globales", () => {
  const s = demoState(now);
  s.ots[0].owner = "Ángela";
  const result = workOrderOverview(s, " ANGELA ", "all", now);
  assert.deepEqual(
    result.rows.map((r: any) => r.ot.id),
    [s.ots[0].id],
  );
  assert.equal(result.counts.all, 2);
  assert.equal(result.counts.open, 2);
  assert.equal(workOrderOverview(s, "inexistente", "all", now).rows.length, 0);
});
test("R39 completa exige ítems cubiertos; OT vacía no se cuenta completa", () => {
  const s = demoState(now);
  s.items = s.items.filter(
    (i) => i.otId === s.ots[1].id && i.code === "KIT-080",
  );
  const result = workOrderOverview(s, "", "complete", now);
  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].ot.id, s.ots[1].id);
  assert.equal(result.counts.open, 1);
});
test("R39 urgencia usa acciones rojas; recordatorio futuro no crea vencimiento", () => {
  const s = demoState(now);
  assert.equal(workOrderOverview(s, "", "urgent", now).rows.length, 2);
  s.reminders = [];
  for (const r of s.requests) r.dueAt = "2026-11-01T15:00:00Z";
  assert.equal(workOrderOverview(s, "", "urgent", now).rows.length, 0);
  assert.equal(workOrderOverview(s, "", "open", now).rows.length, 2);
});
test("R41 última respuesta por fecha y recordatorio abierto más antiguo", () => {
  const s = demoState(now),
    requestId = s.requests[0].id;
  s.messages = [
    {
      id: "new",
      requestId,
      text: "Nueva",
      channel: "email",
      receivedAt: "2026-10-25T14:00:00Z",
    },
    {
      id: "old",
      requestId,
      text: "Anterior",
      channel: "whatsapp",
      receivedAt: "2026-10-24T14:00:00Z",
    },
    {
      id: "other",
      requestId: s.requests[1].id,
      text: "Ajena",
      channel: "email",
      receivedAt: now,
    },
  ];
  s.reminders = [
    {
      id: "done",
      requestId,
      owner: "Ana",
      note: "Terminada",
      dueAt: "2026-10-20T10:00:00Z",
      done: true,
      notifiedAt: null,
    },
    {
      id: "future",
      requestId,
      owner: "Ana",
      note: "Futura",
      dueAt: "2026-11-01T10:00:00Z",
      done: false,
      notifiedAt: null,
    },
    {
      id: "late",
      requestId,
      owner: "Luis",
      note: "Vencida",
      dueAt: "2026-10-25T10:00:00Z",
      done: false,
      notifiedAt: null,
    },
  ];
  const before = JSON.stringify(s),
    result = requestActivity(s, requestId, now);
  assert.equal(result.messageCount, 2);
  assert.equal(result.lastReceivedAt, "2026-10-25T14:00:00Z");
  assert.equal(result.nextReminder.id, "late");
  assert.equal(result.overdueReminders, 1);
  assert.equal(JSON.stringify(s), before);
});
test("R41 actividad vacía no inventa respuesta ni recordatorio", () => {
  const s = demoState(now),
    requestId = s.requests[2].id;
  s.reminders = [];
  assert.deepEqual(requestActivity(s, requestId, now), {
    messageCount: 0,
    lastReceivedAt: null,
    nextReminder: null,
    overdueReminders: 0,
  });
});
