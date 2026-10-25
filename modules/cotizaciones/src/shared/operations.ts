import { cell, type State } from "./domain.js";
import { itemSummary, requestSummary, type Tone } from "./presentation.js";

export type Attention = {
  id: string;
  kind: "reminder" | "no-response" | "unscheduled" | "unassigned";
  otId: string;
  requestId?: string;
  reminderId?: string;
  itemId?: string;
  supplierId?: string;
  title: string;
  detail: string;
  owner: string;
  action: string;
  tone: Tone;
  dueAt?: string;
};
export function attentionItems(
  s: State,
  otId?: string,
  now = new Date().toISOString(),
): Attention[] {
  const tasks: Attention[] = [];
  const requests = s.requests.filter((r) => !otId || r.otId === otId);
  for (const r of requests) {
    const ot = s.ots.find((o) => o.id === r.otId)!;
    const provider = s.suppliers.find((p) => p.id === r.supplierId)!;
    const reminders = s.reminders.filter(
      (x) => x.requestId === r.id && !x.done,
    );
    for (const reminder of reminders.filter(
      (x) => Date.parse(x.dueAt) <= Date.parse(now),
    )) {
      tasks.push({
        id: `reminder:${reminder.id}`,
        kind: "reminder",
        otId: r.otId,
        requestId: r.id,
        reminderId: reminder.id,
        supplierId: r.supplierId,
        title: "Recordatorio vencido",
        detail: `${provider.name} · ${reminder.note}`,
        owner: reminder.owner,
        action: "Reprogramar",
        tone: "red",
        dueAt: reminder.dueAt,
      });
    }
    const summary = requestSummary(s, r.id, now);
    const overdue = !summary.received && Date.parse(r.dueAt) <= Date.parse(now);
    const hasDueReminder = reminders.some(
      (x) => Date.parse(x.dueAt) <= Date.parse(now),
    );
    if (
      summary.tone === "green" ||
      hasDueReminder ||
      (!overdue && reminders.length)
    )
      continue;
    tasks.push({
      id: `request:${r.id}`,
      kind: overdue ? "no-response" : "unscheduled",
      otId: r.otId,
      requestId: r.id,
      supplierId: r.supplierId,
      title: overdue
        ? "Plazo vencido sin respuesta"
        : "Sin próxima acción programada",
      detail: `${provider.name} · ${summary.nextAction}`,
      owner: ot.owner,
      action: overdue ? "Registrar respuesta" : "Programar seguimiento",
      tone: overdue ? "red" : "amber",
      dueAt: r.dueAt,
    });
  }
  for (const i of s.items.filter((i) => !otId || i.otId === otId)) {
    if (s.requests.some((r) => r.otId === i.otId && r.itemIds.includes(i.id)))
      continue;
    tasks.push({
      id: `item:${i.id}`,
      kind: "unassigned",
      otId: i.otId,
      itemId: i.id,
      title: "Ítem sin proveedor",
      detail: `${i.code} · ${i.description}`,
      owner: s.ots.find((o) => o.id === i.otId)!.owner,
      action: "Seleccionar proveedor",
      tone: "amber",
    });
  }
  const priority = {
    reminder: 0,
    "no-response": 1,
    unscheduled: 2,
    unassigned: 3,
  };
  return tasks.sort(
    (a, b) =>
      priority[a.kind] - priority[b.kind] ||
      (a.dueAt ?? "").localeCompare(b.dueAt ?? "") ||
      a.id.localeCompare(b.id),
  );
}
export function sortItems(
  s: State,
  items: State["items"],
  sort: string,
  now = new Date().toISOString(),
  supplierId = "",
): State["items"] {
  const rank = { gray: 0, red: 0, amber: 1, green: 2, info: 3 };
  return items.slice().sort((a, b) => {
    if (sort === "priority") {
      const delta =
        rank[itemSummary(s, a.id, now, supplierId).tone] -
        rank[itemSummary(s, b.id, now, supplierId).tone];
      if (delta) return delta;
    }
    return sort === "description"
      ? a.description.localeCompare(b.description, "es", { numeric: true })
      : a.code.localeCompare(b.code, "es", { numeric: true });
  });
}
export function offerConditions(
  s: State,
  itemId: string,
  supplierId: string,
  now = new Date().toISOString(),
): string[] {
  const i = s.items.find((i) => i.id === itemId)!;
  const c = cell(s, itemId, supplierId, now),
    o = c.offer;
  if (!o)
    return [
      c.tone === "gray" ? "No solicitado a este proveedor" : "Oferta pendiente",
    ];
  const conditions: string[] = [];
  if (c.label === "Vencida")
    conditions.push("Oferta vencida · renovar vigencia");
  if (o.quantity < i.quantity)
    conditions.push(`Faltan ${i.quantity - o.quantity} ${i.unit}`);
  if (!o.reviewed) conditions.push("Revisión técnica pendiente");
  if (o.tax === "no_indicado") conditions.push("Impuestos por precisar");
  return conditions;
}
export function matrixCsv(
  s: State,
  otId: string,
  items: State["items"],
  suppliers: State["suppliers"],
  now = new Date().toISOString(),
): string {
  const ot = s.ots.find((o) => o.id === otId);
  if (!ot) throw new Error("OT inexistente");
  const rows: unknown[][] = [
    [
      "OT",
      "Referencia",
      "Descripción",
      "Cantidad requerida",
      "Unidad",
      "Proveedor",
      "Estado",
      "Cantidad ofrecida",
      "Cantidad faltante en esta oferta",
      "Precio unitario",
      "Moneda",
      "Impuestos",
      "Vigencia",
      "Revisión técnica",
      "Fuente ID",
    ],
  ];
  for (const i of items.filter((i) => i.otId === otId)) {
    for (const p of suppliers) {
      const c = cell(s, i.id, p.id, now),
        o = c.offer;
      rows.push([
        ot.code,
        i.code,
        i.description,
        i.quantity,
        i.unit,
        p.name,
        c.label,
        o?.quantity ?? "",
        o ? Math.max(0, i.quantity - o.quantity) : "",
        o?.unitPrice ?? "",
        o?.currency ?? "",
        o?.tax ?? "",
        o?.validUntil ?? "",
        o ? (o.reviewed ? "Revisada" : "Pendiente") : "",
        o?.sourceId ?? "",
      ]);
    }
  }
  const escape = (v: unknown) => {
    let text = String(v);
    if (typeof v === "string" && /^[\s\u0000-\u001f]*[=+\-@]/.test(text))
      text = "'" + text;
    return `"${text.replaceAll('"', '""')}"`;
  };
  return "\uFEFF" + rows.map((row) => row.map(escape).join(";")).join("\r\n");
}
