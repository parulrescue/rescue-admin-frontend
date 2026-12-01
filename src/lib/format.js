// Shared formatting / parsing helpers (identical in both frontends).

const LOCALE = "en-IN";
const pad = (n) => String(n).padStart(2, "0");

/**
 * Parse anything date-like into a local Date.
 * "YYYY-MM-DD" and "YYYY-MM-DDTHH:mm" are treated as LOCAL time (no UTC shift);
 * full ISO strings / Date objects are passed through.
 */
export function parseDateValue(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(String(v));
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

/** Date → "YYYY-MM-DD" (local) */
export const toDateValue = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Date → "YYYY-MM-DDTHH:mm" (local, same shape as <input type="datetime-local">) */
export const toDateTimeValue = (d) => `${toDateValue(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Any date string → "YYYY-MM-DDTHH:mm" local, or "" */
export function toDatetimeLocal(v) {
  const d = parseDateValue(v);
  return d ? toDateTimeValue(d) : "";
}

/** "1 Mar 2026" */
export function formatDate(v, fallback = "—") {
  const d = parseDateValue(v);
  return d ? d.toLocaleDateString(LOCALE, { day: "numeric", month: "short", year: "numeric" }) : fallback;
}

/** "1 Mar 2026, 4:30 pm" */
export function formatDateTime(v, fallback = "—") {
  const d = parseDateValue(v);
  return d
    ? d.toLocaleString(LOCALE, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
    : fallback;
}

/** "4:30 pm" */
export function formatTime(v, fallback = "") {
  const d = parseDateValue(v);
  return d ? d.toLocaleTimeString(LOCALE, { hour: "numeric", minute: "2-digit" }) : fallback;
}

/** ₹1,23,456.5 */
export function formatCurrency(n) {
  const num = Number(n || 0);
  return `₹${num.toLocaleString(LOCALE, { maximumFractionDigits: 2 })}`;
}

export const digitsOnly = (v) => String(v ?? "").replace(/\D/g, "");
export const usernameOnly = (v) => String(v ?? "").replace(/[^a-z_]/g, "");

/** Pull the API error message out of an axios error. */
export const getErrorMessage = (err, fallback = "Something went wrong") =>
  err?.response?.data?.error?.message || fallback;

/** Yup ValidationError (abortEarly: false) → { field: message } */
export function yupErrors(err) {
  const out = {};
  (err?.inner || []).forEach((e) => {
    if (e.path && !out[e.path]) out[e.path] = e.message;
  });
  return out;
}

/** Sequelize raw+nest sometimes returns a single object instead of an array. */
export const asArray = (v) => (Array.isArray(v) ? v : v?.id ? [v] : []);

export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "?";
