import { cell, type State } from "./domain.js";
export type Tone = "green" | "amber" | "red" | "gray" | "info";
export function workspaceRevision(
  action: string,
  result: Record<string, unknown>,
): number | null {
  const actions = [
    "ot",
    "supplier",
    "item",
    "request",
    "message",
    "offer",
    "reminder",
    "reminderDone",
    "reminderReschedule",
    "requestSent",
    "requestItemsAdded",
    "demoSeed",
    "exampleSeed",
    "intakeApplied",
    "intakeResponseRegistered",
  ];
  return actions.includes(action) &&
    Number.isInteger(result.revision) &&
    (result.revision as number) >= 0
    ? (result.revision as number)
    : null;
}
export function requestSummary(
  s: State,
  id: string,
  now = new Date().toISOString(),
) {
  const r = s.requests.find((r) => r.id === id);
  if (!r) throw new Error("Solicitud inexistente");
  const lines = s.items
      .filter((i) => r.itemIds.includes(i.id))
      .map((i) => ({ item: i, cell: cell(s, i.id, r.supplierId, now) })),
    received = s.messages.some((m) => m.requestId === id),
    covered = lines.filter((l) => l.cell.tone === "green").length,
    partial = lines.filter(
      (l) =>
        l.cell.offer &&
        l.cell.tone === "amber" &&
        l.cell.offer.quantity < l.item.quantity,
    ).length,
    missing = lines.filter(
      (l) => l.cell.tone === "red" || l.cell.tone === "gray",
    ).length,
    review = lines.filter(
      (l) =>
        l.cell.tone === "amber" &&
        !(l.cell.offer && l.cell.offer.quantity < l.item.quantity),
    ).length,
    total = lines.length;
  const complete = total > 0 && covered === total;
  const label = complete
    ? "Cotización completa"
    : !received
      ? "Sin respuesta"
      : !lines.some((l) => l.cell.offer)
        ? "Respuesta sin oferta"
        : partial || missing
          ? "Respuesta parcial"
          : "Revisión pendiente";
  const tone: Tone = complete
    ? "green"
    : !received
      ? "red"
      : partial || missing || review
        ? "amber"
        : "info";
  const nextAction = complete
    ? "Ofertas listas para evaluación comercial"
    : !received
      ? "Solicitar respuesta al proveedor"
      : partial
        ? "Confirmar la cantidad pendiente y los ítems que faltan"
        : missing
          ? `Pedir oferta de ${missing} ítem${missing === 1 ? "" : "s"} pendiente${missing === 1 ? "" : "s"}${review ? ` y revisar ${review} equivalencia${review === 1 ? "" : "s"}` : ""}`
          : review
            ? "Revisar equivalencia técnica e impuestos"
            : "Registrar las ofertas de la respuesta";
  return {
    label,
    tone,
    covered,
    total,
    partial,
    missing,
    review,
    received,
    nextAction,
    lines,
  };
}
export function itemSummary(
  s: State,
  id: string,
  now = new Date().toISOString(),
  supplierId = "",
) {
  const i = s.items.find((i) => i.id === id);
  if (!i) throw new Error("Ítem inexistente");
  const cells = s.suppliers
    .filter((p) => !supplierId || p.id === supplierId)
    .map((p) => cell(s, id, p.id, now))
    .filter((c) => c.tone !== "gray");
  const tone: Tone = cells.some((c) => c.tone === "green")
    ? "green"
    : cells.some((c) => c.tone === "amber")
      ? "amber"
      : cells.length
        ? "red"
        : "gray";
  const label =
    tone === "green"
      ? "Cotizado"
      : tone === "amber"
        ? "Por resolver"
        : tone === "gray"
          ? "Sin proveedor"
          : "Sin oferta vigente";
  const nextAction =
    tone === "green"
      ? "Comparar condiciones de la oferta"
      : tone === "amber"
        ? "Revisar cantidad, equivalencia e impuestos"
        : tone === "gray"
          ? "Asignar un proveedor"
          : "Solicitar o renovar oferta";
  return { tone, label, nextAction, cells };
}
export function filterItems(
  s: State,
  otId: string,
  query: string,
  status: string,
  supplierId = "",
  now = new Date().toISOString(),
) {
  const q = query
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return s.items
    .filter((i) => i.otId === otId)
    .filter((i) =>
      `${i.code} ${i.description}`
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .includes(q),
    )
    .filter((i) => {
      const { tone } = itemSummary(s, i.id, now, supplierId);
      return (
        status === "all" ||
        (status === "covered" && tone === "green") ||
        (status === "review" && tone === "amber") ||
        (status === "missing" && (tone === "red" || tone === "gray")) ||
        (status === "open" && tone !== "green")
      );
    });
}
export function deadlineLabel(
  due: string,
  done = false,
  now = new Date().toISOString(),
): { label: string; tone: Tone } {
  if (done) return { label: "Completado", tone: "green" };
  const delta = Date.parse(due) - Date.parse(now),
    hours = Math.abs(delta) / 3600000;
  const quantity =
      hours < 1
        ? Math.max(1, Math.round(hours * 60))
        : hours < 24
          ? Math.max(1, delta <= 0 ? Math.floor(hours) : Math.ceil(hours))
          : Math.max(1, Math.floor(hours / 24)),
    unit =
      hours < 1 ? "min" : hours < 24 ? "h" : quantity === 1 ? "día" : "días";
  return {
    label:
      delta <= 0
        ? `Vencido hace ${quantity} ${unit}`
        : `En ${quantity} ${unit}`,
    tone: delta <= 0 ? "red" : hours <= 24 ? "amber" : "info",
  };
}
export function channelLabel(v: string) {
  return (
    (
      {
        whatsapp: "WhatsApp",
        email: "Correo",
        telefono: "Teléfono",
        portal: "Portal",
        manual: "Registro manual",
      } as Record<string, string>
    )[v] ?? v
  );
}
export function tableOriginLabel(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata))
    return null;
  const value = metadata as Record<string, unknown>;
  if (
    value.positionVersion !== "sheet-row/1.0" ||
    typeof value.sheet !== "string" ||
    !value.sheet.trim() ||
    typeof value.sourceRow !== "number" ||
    !Number.isSafeInteger(value.sourceRow) ||
    value.sourceRow < 1
  )
    return null;
  return `Hoja «${value.sheet}» · fila ${value.sourceRow}`;
}
