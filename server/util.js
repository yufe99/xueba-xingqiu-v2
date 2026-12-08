export function uid() {
  return crypto.randomUUID();
}

export function nowIso() {
  return new Date().toISOString();
}

export function cleanText(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

export function isValidUsername(value) {
  return /^[A-Za-z0-9_]{4,20}$/.test(value);
}

export function isValidPassword(value) {
  return typeof value === "string" && value.length >= 6 && value.length <= 32;
}
