import { coverage, type State } from "./domain.js";
import { attentionItems } from "./operations.js";
const searchable = (text: string) =>
  text
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function workOrderOverview(
  s: State,
  query = "",
  filter = "all",
  now = new Date().toISOString(),
) {
  const tasks = attentionItems(s, undefined, now);
  const all = s.ots.map((ot) => {
    const progress = coverage(s, ot.id, now);
    return {
      ot,
      progress,
      complete: progress.total > 0 && progress.covered === progress.total,
      overdueActions: tasks.filter((t) => t.otId === ot.id && t.tone === "red")
        .length,
    };
  });
  const counts = {
    all: all.length,
    open: all.filter((r) => !r.complete).length,
    complete: all.filter((r) => r.complete).length,
    urgent: all.filter((r) => r.overdueActions > 0).length,
  };
  const q = searchable(query);
  return {
    counts,
    rows: all
      .filter((r) =>
        searchable(`${r.ot.code} ${r.ot.client} ${r.ot.owner}`).includes(q),
      )
      .filter(
        (r) =>
          filter === "all" ||
          (filter === "open" && !r.complete) ||
          (filter === "complete" && r.complete) ||
          (filter === "urgent" && r.overdueActions > 0),
      ),
  };
}
export function requestActivity(
  s: State,
  requestId: string,
  now = new Date().toISOString(),
) {
  const messages = s.messages
    .filter((m) => m.requestId === requestId)
    .slice()
    .sort(
      (a, b) =>
        Date.parse(b.receivedAt) - Date.parse(a.receivedAt) ||
        a.id.localeCompare(b.id),
    );
  const reminders = s.reminders
    .filter((r) => r.requestId === requestId && !r.done)
    .slice()
    .sort(
      (a, b) =>
        Date.parse(a.dueAt) - Date.parse(b.dueAt) || a.id.localeCompare(b.id),
    );
  return {
    messageCount: messages.length,
    lastReceivedAt: messages[0]?.receivedAt ?? null,
    nextReminder: reminders[0] ?? null,
    overdueReminders: reminders.filter(
      (r) => Date.parse(r.dueAt) <= Date.parse(now),
    ).length,
  };
}
