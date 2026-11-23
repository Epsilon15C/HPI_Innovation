import { test } from "node:test";
import assert from "node:assert/strict";
import {
  localDateISO,
  monthCalendar,
  peruDateTime,
  calendarDayISO,
} from "../../shared/calendar-date.js";

test("R32: fecha local, calendario bisiesto", () => {
  assert.equal(localDateISO(new Date(2026, 9, 19, 23, 59)), "2026-10-19");
  assert.deepEqual(monthCalendar(2028, 1), { offset: 1, days: 29 });
});

test("R33: Perú UTC-05:00 define el cambio de día y la hora visible, sin depender del equipo", () => {
  assert.equal(
    localDateISO(new Date("2026-10-20T04:59:00Z")),
    "2026-10-19",
  );
  assert.equal(
    localDateISO(new Date("2026-10-20T05:00:00Z")),
    "2026-10-20",
  );
  assert.match(
    peruDateTime(new Date("2026-10-20T04:59:00Z")),
    /23:59:00/,
  );
  assert.ok(peruDateTime().endsWith("UTC−05:00"));
  assert.equal(calendarDayISO(2026, 9, 19), "2026-10-19");
  assert.equal(
    localDateISO(new Date("2026-11-01T04:59:59Z")),
    "2026-10-31",
  );
  assert.equal(
    localDateISO(new Date("2026-11-01T05:00:00Z")),
    "2026-11-01",
  );
  assert.equal(
    localDateISO(new Date("2027-01-01T04:59:59Z")),
    "2026-12-31",
  );
});
