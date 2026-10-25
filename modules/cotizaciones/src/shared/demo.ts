import { emptyState, applyCommand, type State } from "./domain.js";
export function demoState(): State {
  let s = emptyState();
  const now = new Date().toISOString(),
    day = (n: number) => new Date(Date.now() + n * 86400000).toISOString(),
    add = (c: unknown) => {
      s = applyCommand(s, c, now);
    };
  for (const [code, client] of [
    ["DEMO-2401", "Minera de ejemplo"],
    ["DEMO-2402", "Taller de ejemplo"],
    ["DEMO-2403", "Operaciones de ejemplo"],
  ])
    add({
      type: "ot",
      code,
      client,
      owner: "Equipo de ventas",
      neededAt: day(7).slice(0, 10),
    });
  for (const [name, contact, channel] of [
    ["Hidráulica Andina · Demo", "Ana · contacto ficticio", "whatsapp"],
    ["Sellos del Centro · Demo", "Luis · contacto ficticio", "email"],
    ["Industrial Norte · Demo", "Carla · contacto ficticio", "portal"],
  ])
    add({ type: "supplier", name, contact, channel });
  const specs = [
    ["KIT-080", "Kit de sellos de cilindro", 2, "kit"],
    ["BUJ-045", "Buje de bronce Ø45", 4, "und"],
    ["VAS-063", "Vástago cromado Ø63", 1, "und"],
    ["GUI-080", "Anillo guía Ø80", 2, "und"],
  ];
  for (const o of s.ots)
    for (const [code, description, quantity, unit] of specs.slice(
      0,
      o === s.ots[0] ? 4 : 2,
    ))
      add({ type: "item", otId: o.id, code, description, quantity, unit });
  for (const o of s.ots)
    for (const p of s.suppliers.slice(0, o === s.ots[0] ? 3 : 2))
      add({
        type: "request",
        otId: o.id,
        supplierId: p.id,
        itemIds: s.items.filter((i) => i.otId === o.id).map((i) => i.id),
        dueAt: day(-1),
      });
  for (const [idx, r] of s.requests.entries()) {
    if (idx === 2) continue;
    add({
      type: "message",
      requestId: r.id,
      channel: s.suppliers.find((p) => p.id === r.supplierId)!.channel,
      text: "Respuesta de demostración: KIT-080, 2 kits, precio unitario 125 PEN sin impuestos. Entrega 3 días. BUJ-045 pendiente de confirmación. Datos ficticios.",
      receivedAt: now,
    });
    const src = s.messages.at(-1)!;
    for (const [j, i] of s.items
      .filter((i) => r.itemIds.includes(i.id))
      .entries()) {
      if (j > 1) continue;
      add({
        type: "offer",
        requestId: r.id,
        itemId: i.id,
        sourceId: src.id,
        quantity: idx === 1 && j === 1 ? 1 : i.quantity,
        unitPrice: j === 0 ? 125 : 85,
        currency: "PEN",
        leadDays: 3,
        validUntil: day(10).slice(0, 10),
        tax: "excluido",
        reviewed: j === 0,
      });
    }
  }
  for (const r of s.requests.slice(0, 4))
    add({
      type: "reminder",
      requestId: r.id,
      owner: "Equipo de ventas",
      dueAt: day(r === s.requests[0] ? -1 : 1),
      note: "Confirmar cantidades y plazo de los ítems pendientes",
    });
  return s;
}
