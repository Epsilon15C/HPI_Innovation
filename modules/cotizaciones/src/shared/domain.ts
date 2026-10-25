import { z } from "zod";
const text = z.string().trim().min(1).max(500),
  id = z.string().min(1).max(100),
  date = z.iso.date(),
  instant = z.iso
    .datetime({ offset: true })
    .transform((v) => new Date(v).toISOString());
export const channel = z.enum([
  "whatsapp",
  "email",
  "telefono",
  "portal",
  "manual",
]);
const ot = z.object({
  id,
  code: text,
  client: text,
  owner: text,
  neededAt: date,
});
const item = z.object({
  id,
  otId: id,
  code: text,
  description: text,
  quantity: z.number().positive(),
  unit: text,
});
const supplier = z.object({ id, name: text, contact: text, channel });
const request = z.object({
  id,
  otId: id,
  supplierId: id,
  itemIds: z.array(id).min(1),
  dueAt: instant,
  sentAt: instant.nullable(),
});
const message = z.object({
  id,
  requestId: id,
  channel,
  text: z.string().min(1).max(50000),
  receivedAt: instant,
});
const offer = z.object({
  id,
  requestId: id,
  itemId: id,
  sourceId: id,
  quantity: z.number().positive(),
  unitPrice: z.number().nonnegative(),
  currency: z.enum(["PEN", "USD", "EUR"]),
  leadDays: z.number().int().nonnegative(),
  validUntil: date,
  tax: z.enum(["incluido", "excluido", "no_indicado"]),
  reviewed: z.boolean(),
  createdAt: instant,
});
const reminder = z.object({
  id,
  requestId: id,
  owner: text,
  dueAt: instant,
  note: text,
  done: z.boolean(),
  notifiedAt: instant.nullable(),
});
export const StateSchema = z.object({
  ots: z.array(ot),
  items: z.array(item),
  suppliers: z.array(supplier),
  requests: z.array(request),
  messages: z.array(message),
  offers: z.array(offer),
  reminders: z.array(reminder),
});
export type State = z.infer<typeof StateSchema>;
export type Offer = State["offers"][number];
export const commandSchema = z.discriminatedUnion("type", [
  ot.omit({ id: true }).extend({ type: z.literal("ot") }),
  item.omit({ id: true }).extend({ type: z.literal("item") }),
  supplier.omit({ id: true }).extend({ type: z.literal("supplier") }),
  request
    .omit({ id: true, sentAt: true })
    .extend({ type: z.literal("request") }),
  message.omit({ id: true }).extend({ type: z.literal("message") }),
  offer
    .omit({ id: true, createdAt: true })
    .extend({ type: z.literal("offer") }),
  reminder
    .omit({ id: true, done: true, notifiedAt: true })
    .extend({ type: z.literal("reminder") }),
  z.object({ type: z.literal("reminderDone"), id }),
  z.object({ type: z.literal("reminderReschedule"), id, dueAt: instant }),
  z.object({ type: z.literal("requestSent"), id }),
  z.object({
    type: z.literal("requestItemsAdded"),
    id,
    itemIds: z.array(id).min(1).max(10000),
  }),
]);
export type Command = z.infer<typeof commandSchema>;
export function emptyState(): State {
  return {
    ots: [],
    items: [],
    suppliers: [],
    requests: [],
    messages: [],
    offers: [],
    reminders: [],
  };
}
function req<T>(v: T | undefined, msg = "Referencia inexistente"): T {
  if (!v) throw new Error(msg);
  return v;
}
export function applyCommand(
  state: State,
  input: unknown,
  now = new Date().toISOString(),
): State {
  const c = commandSchema.parse(input),
    s = structuredClone(state),
    newId = crypto.randomUUID();
  if (c.type === "ot") {
    if (s.ots.some((x) => x.code.toLowerCase() === c.code.toLowerCase()))
      throw new Error("El código de OT ya existe");
    s.ots.push({ id: newId, ...c });
  } else if (c.type === "supplier") {
    if (s.suppliers.some((x) => x.name.toLowerCase() === c.name.toLowerCase()))
      throw new Error("El proveedor ya existe");
    s.suppliers.push({ id: newId, ...c });
  } else if (c.type === "item") {
    req(
      s.ots.find((x) => x.id === c.otId),
      "OT inexistente",
    );
    s.items.push({ id: newId, ...c });
  } else if (c.type === "request") {
    req(s.ots.find((x) => x.id === c.otId));
    req(s.suppliers.find((x) => x.id === c.supplierId));
    if (
      new Set(c.itemIds).size !== c.itemIds.length ||
      c.itemIds.some(
        (i) => !s.items.some((x) => x.id === i && x.otId === c.otId),
      )
    )
      throw new Error("Ítems ajenos o repetidos");
    if (
      s.requests.some((x) => x.otId === c.otId && x.supplierId === c.supplierId)
    )
      throw new Error("Ya existe una solicitud para esta OT y proveedor");
    s.requests.push({ id: newId, ...c, sentAt: null });
  } else if (c.type === "requestItemsAdded") {
    const r = req(
      s.requests.find((x) => x.id === c.id),
      "Solicitud inexistente",
    );
    if (
      new Set(c.itemIds).size !== c.itemIds.length ||
      c.itemIds.some(
        (id) =>
          r.itemIds.includes(id) ||
          !s.items.some((i) => i.id === id && i.otId === r.otId),
      )
    )
      throw new Error("Ítems ajenos, repetidos o ya incluidos");
    r.itemIds.push(...c.itemIds);
  } else if (c.type === "message") {
    req(s.requests.find((x) => x.id === c.requestId));
    s.messages.push({ id: newId, ...c });
  } else if (c.type === "offer") {
    const r = req(s.requests.find((x) => x.id === c.requestId));
    if (!r.itemIds.includes(c.itemId))
      throw new Error("Ítem ajeno a la solicitud");
    req(
      s.messages.find(
        (x) => x.id === c.sourceId && x.requestId === c.requestId,
      ),
      "Fuente ajena o inexistente",
    );
    s.offers.push({ id: newId, ...c, createdAt: now });
  } else if (c.type === "reminder") {
    req(s.requests.find((x) => x.id === c.requestId));
    s.reminders.push({ id: newId, ...c, done: false, notifiedAt: null });
  } else if (c.type === "reminderDone") {
    req(s.reminders.find((x) => x.id === c.id)).done = true;
  } else if (c.type === "reminderReschedule") {
    const r = req(s.reminders.find((x) => x.id === c.id));
    r.dueAt = c.dueAt;
    r.done = false;
    r.notifiedAt = null;
  } else if (c.type === "requestSent") {
    req(s.requests.find((x) => x.id === c.id)).sentAt = now;
  }
  return StateSchema.parse(s);
}
export function latestOffers(s: State, requestId: string, itemId: string) {
  return s.offers
    .filter((o) => o.requestId === requestId && o.itemId === itemId)
    .slice(-1);
}
export function cell(
  s: State,
  itemId: string,
  supplierId: string,
  now = new Date().toISOString(),
): { tone: "green" | "amber" | "red" | "gray"; label: string; offer?: Offer } {
  const i = req(s.items.find((x) => x.id === itemId)),
    r = s.requests.find(
      (x) =>
        x.otId === i.otId &&
        x.supplierId === supplierId &&
        x.itemIds.includes(itemId),
    );
  if (!r) return { tone: "gray", label: "No solicitado" };
  const o = latestOffers(s, r.id, itemId)[0];
  if (!o) return { tone: "red", label: "Sin oferta" };
  if (
    o.validUntil <
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Lima",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(now))
  )
    return { tone: "red", label: "Vencida", offer: o };
  if (!o.reviewed)
    return { tone: "amber", label: "Revisar equivalencia", offer: o };
  if (o.quantity < i.quantity)
    return {
      tone: "amber",
      label: `Parcial · ${o.quantity}/${i.quantity}`,
      offer: o,
    };
  if (o.tax === "no_indicado")
    return { tone: "amber", label: "Precisar impuestos", offer: o };
  return { tone: "green", label: "Cotizado", offer: o };
}
export function coverage(
  s: State,
  otId: string,
  now = new Date().toISOString(),
) {
  const items = s.items.filter((i) => i.otId === otId),
    missing = items.filter(
      (i) =>
        !s.suppliers.some((p) => cell(s, i.id, p.id, now).tone === "green"),
    ),
    covered = items.length - missing.length;
  return {
    covered,
    total: items.length,
    percent: items.length ? Math.round((covered / items.length) * 100) : 0,
    missing,
  };
}
export function remindersDue(s: State, now = new Date().toISOString()) {
  return s.reminders.filter(
    (r) => !r.done && Date.parse(r.dueAt) <= Date.parse(now),
  );
}
export const extractionSchema = z
  .object({
    sourceId: id,
    lines: z
      .array(
        z
          .object({
            itemId: id,
            quantity: z.number().positive().nullable(),
            unitPrice: z.number().nonnegative().nullable(),
            currency: z.enum(["PEN", "USD", "EUR"]).nullable(),
            quote: z.string().min(1).max(2000),
            confidence: z.number().min(0).max(1),
          })
          .strict(),
      )
      .max(200),
  })
  .strict();
export function validateExtraction(s: State, input: unknown) {
  const p = extractionSchema.parse(input),
    source = req(s.messages.find((m) => m.id === p.sourceId)),
    r = req(s.requests.find((x) => x.id === source.requestId));
  for (const l of p.lines) {
    if (!r.itemIds.includes(l.itemId)) throw new Error("Ítem ajeno");
    if (!source.text.includes(l.quote))
      throw new Error("La cita no existe en la fuente");
  }
  return p;
}
export function followup(
  s: State,
  r: State["requests"][number],
  now = new Date().toISOString(),
) {
  const p = req(s.suppliers.find((p) => p.id === r.supplierId)),
    ot = req(s.ots.find((o) => o.id === r.otId)),
    missing = s.items.filter(
      (i) =>
        r.itemIds.includes(i.id) && cell(s, i.id, p.id, now).tone !== "green",
    );
  return `Hola, ${p.contact}. Damos seguimiento a ${ot.code}. ${missing.length ? "Queda pendiente confirmar: " + missing.map((i) => `${i.code} · ${i.description} (${i.quantity} ${i.unit})`).join("; ") : "Tenemos los ítems cotizados de esta solicitud"}. Por favor, indicar cantidad disponible, precio y moneda, impuestos, plazo y vigencia. Gracias.`;
}
