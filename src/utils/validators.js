export function sanitizeText(value, maxLength = 1000) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function isValidEmail(email) {
  if (!email) return true; // Optional in some forms
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone) {
  if (!phone) return false;
  return /^[+\d\s()-]{7,25}$/.test(phone.trim());
}