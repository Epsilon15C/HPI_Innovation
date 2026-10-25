import { emptyState, applyCommand, type State } from "./domain.js";
/** Caso ficticio coherente: los valores de cada oferta están en su mensaje. */
export function demoState(at = new Date().toISOString()): State {
  let s = emptyState();
  const base = Date.parse(at),
    time = (hours: number) => new Date(base + hours * 3600000).toISOString(),
    add = (c: unknown) => (s = applyCommand(s, c, at));
  for (const [code, client] of [
    ["DEMO-2401", "Minera de ejemplo"],
    ["DEMO-2402", "Taller de ejemplo"],
  ])
    add({
      type: "ot",
      code,
      client,
      owner: "Equipo de ventas",
      neededAt: time(168).slice(0, 10),
    });
  for (const [name, contact, channel] of [
    ["Hidráulica Andina · Demo", "Ana · contacto ficticio", "whatsapp"],
    ["Sellos del Centro · Demo", "Luis · contacto ficticio", "email"],
    ["Industrial Norte · Demo", "Carla · contacto ficticio", "portal"],
  ])
    add({ type: "supplier", name, contact, channel });
  for (const o of s.ots)
    for (const [code, description, quantity, unit] of [
      ["KIT-080", "Kit de sellos de cilindro", 2, "kit"],
      ["BUJ-045", "Buje de bronce Ø45", 4, "und"],
      ["VAS-063", "Vástago cromado Ø63", 1, "und"],
      ["GUI-080", "Anillo guía Ø80", 2, "und"],
    ].slice(0, o === s.ots[0] ? 4 : 2))
      add({ type: "item", otId: o.id, code, description, quantity, unit });
  for (const o of s.ots)
    for (const [idx, p] of s.suppliers.entries())
      add({
        type: "request",
        otId: o.id,
        supplierId: p.id,
        itemIds: s.items.filter((i) => i.otId === o.id).map((i) => i.id),
        dueAt: time(idx === 0 ? 24 : idx === 1 ? -24 : -4),
      });
  for (const r of s.requests)
    s = applyCommand(s, { type: "requestSent", id: r.id }, time(-48));
  for (const o of s.ots)
    for (const [idx, p] of s.suppliers.entries()) {
      const r = s.requests.find(
        (r) => r.otId === o.id && r.supplierId === p.id,
      )!;
      if (idx === 2) continue;
      const items = s.items.filter((i) => r.itemIds.includes(i.id));
      const values =
        idx === 0
          ? items
              .filter((i) => i.code !== "GUI-080")
              .map((i) => ({
                i,
                q: i.quantity,
                price:
                  i.code === "KIT-080" ? 125 : i.code === "BUJ-045" ? 85 : 640,
                review: i.code !== "BUJ-045",
              }))
          : items
              .filter((i) => i.code === "KIT-080" || i.code === "BUJ-045")
              .map((i) => ({
                i,
                q: i.code === "BUJ-045" ? 1 : i.quantity,
                price: i.code === "KIT-080" ? 130 : 79,
                review: true,
              }));
      const text =
        "Respuesta ficticia de " +
        p.name +
        ": " +
        values
          .map(
            (v) =>
              v.i.code +
              ": " +
              v.q +
              " " +
              v.i.unit +
              " a " +
              v.price +
              " PEN por " +
              v.i.unit +
              ", impuestos incluidos, entrega 3 días.",
          )
          .join(" ") +
        " Vigente hasta " +
        time(240).slice(0, 10) +
        ". " +
        (idx === 0
          ? "BUJ-045: equivalencia técnica pendiente de revisión. GUI-080: precio aún no confirmado."
          : "BUJ-045: sólo 1 de las 4 unidades solicitadas; las 3 restantes están pendientes. VAS-063 y GUI-080: sin oferta.") +
        " Ejemplo sin envío real.";
      add({
        type: "message",
        requestId: r.id,
        channel: p.channel,
        text,
        receivedAt: time(-2 - idx),
      });
      const sourceId = s.messages.at(-1)!.id;
      for (const v of values)
        add({
          type: "offer",
          requestId: r.id,
          itemId: v.i.id,
          sourceId,
          quantity: v.q,
          unitPrice: v.price,
          currency: "PEN",
          leadDays: 3,
          validUntil: time(240).slice(0, 10),
          tax: "incluido",
          reviewed: v.review,
        });
    }
  const requests = s.requests.filter((r) => r.otId === s.ots[0].id);
  for (const [idx, r] of requests.entries())
    add({
      type: "reminder",
      requestId: r.id,
      owner: idx === 1 ? "Ventas · Luis" : "Equipo de ventas",
      dueAt: time(idx === 0 ? 24 : idx === 1 ? -3 : 4),
      note:
        idx === 0
          ? "Revisar equivalencia de BUJ-045 y pedir precio de GUI-080"
          : idx === 1
            ? "Confirmar 3 bujes restantes y oferta de vástago/anillos"
            : "Contactar por portal: todavía no hay respuesta",
    });
  add({
    type: "reminder",
    requestId: requests[0].id,
    owner: "Equipo de ventas",
    dueAt: time(-24),
    note: "Confirmar recepción de la solicitud · ejemplo completado",
  });
  add({ type: "reminderDone", id: s.reminders.at(-1)!.id });
  return s;
}
