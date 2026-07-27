// Session-slot rules. All times handled in the browser's local timezone,
// stored as UTC ISO strings.

// Allowed windows per weekday. 0=Sun ... 6=Sat.
// Each window is [startHour, endHour] in 24h local time.
export const WINDOWS = {
  0: [[15, 16]],          // Sunday 3–4 PM
  1: [[11, 15]],          // Monday 11 AM–3 PM
  2: [[11, 15]],          // Tuesday
  3: [],                  // Wednesday — excluded
  4: [[11, 15]],          // Thursday
  5: [[11, 15]],          // Friday
  6: [[15, 17]],          // Saturday 3–5 PM
};

export const SLOT_MINUTES = 15;
export const CANCEL_CUTOFF_HOURS = 2;

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function dayName(d) { return DAY_NAMES[d]; }

// Is a given Date within an allowed window (and slot-aligned)?
export function isAllowed(date) {
  const wins = WINDOWS[date.getDay()] || [];
  const h = date.getHours();
  const m = date.getMinutes();
  if (m % SLOT_MINUTES !== 0) return false;
  return wins.some(([s, e]) => (h > s || (h === s && m >= 0)) && (h < e));
}

// All 15-min slot start-times for a given day's windows (as Date objects).
export function slotsForDay(baseDate) {
  const out = [];
  const wins = WINDOWS[baseDate.getDay()] || [];
  for (const [s, e] of wins) {
    for (let h = s; h < e; h++) {
      for (let m = 0; m < 60; m += SLOT_MINUTES) {
        const d = new Date(baseDate);
        d.setHours(h, m, 0, 0);
        out.push(d);
      }
    }
  }
  return out;
}

// The next N days (from today) that have any window, each with its slots.
export function upcomingDays(n = 14) {
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    if ((WINDOWS[d.getDay()] || []).length > 0) {
      days.push({ date: d, slots: slotsForDay(d) });
    }
  }
  return days;
}

// Split a [startHour:startMin, endHour:endMin] range on a day into slot Dates,
// keeping only those inside an allowed window.
export function rangeToSlots(baseDate, startH, startM, endH, endM) {
  const out = [];
  const start = new Date(baseDate); start.setHours(startH, startM, 0, 0);
  const end = new Date(baseDate); end.setHours(endH, endM, 0, 0);
  for (let t = new Date(start); t < end; t = new Date(t.getTime() + SLOT_MINUTES * 60000)) {
    if (isAllowed(t)) out.push(new Date(t));
  }
  return out;
}

export function fmtTime(date) {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
export function fmtDay(date) {
  return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

export function canCancel(startsAt) {
  const cutoff = new Date(startsAt).getTime() - CANCEL_CUTOFF_HOURS * 3600000;
  return Date.now() < cutoff;
}
