// client/src/lib/password.js
// Same minimum rule as the server: 8+ characters, at least one letter and one number.
const RULES = [
  { key: "length", required: true, test: (p) => p.length >= 8 },
  { key: "letter", required: true, test: (p) => /[A-Za-z]/.test(p) },
  { key: "number", required: true, test: (p) => /\d/.test(p) },
  {
    key: "case",
    required: false,
    test: (p) => /[a-z]/.test(p) && /[A-Z]/.test(p),
  },
  { key: "symbol", required: false, test: (p) => /[^A-Za-z0-9]/.test(p) },
  { key: "long", required: false, test: (p) => p.length >= 12 },
];

// Returns the list of rules (with ok true/false), a level and a 0-4 score for the meter
export function checkPassword(password = "") {
  const checks = RULES.map((r) => ({
    key: r.key,
    required: r.required,
    ok: r.test(password),
  }));
  const valid = checks.filter((c) => c.required).every((c) => c.ok);
  const extras = checks.filter((c) => !c.required && c.ok).length;

  let level = "weak";
  if (valid) level = extras === 0 ? "fair" : extras === 1 ? "good" : "strong";
  const score = !password ? 0 : !valid ? 1 : 2 + Math.min(extras, 2);

  return { checks, valid, level, score };
}

export const isPasswordValid = (password) => checkPassword(password).valid;

export const isValidEmail = (value = "") =>
  /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(value.trim());

// Random strong password for new employees, e.g. "Rv7kQ2mX9pLa"
export function generatePassword(length = 12) {
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const all = lower + upper + digits;
  const pick = (set) =>
    set[crypto.getRandomValues(new Uint32Array(1))[0] % set.length];

  const chars = [pick(lower), pick(upper), pick(digits)];
  while (chars.length < length) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
