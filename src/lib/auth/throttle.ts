// The Compose app runs one Next.js process. Reset all counters every five minutes.
// Limits are per email only: a shared cap would let one client lock out everyone.
const duration = 5 * 60 * 1000;
let expires = 0;
const attempts = new Map<string, number>();

export function allowAttempt(email: string) {
  if (Date.now() >= expires) {
    expires = Date.now() + duration;
    attempts.clear();
  }
  const count = attempts.get(email) ?? 0;
  if (count >= 10) return false;
  attempts.set(email, count + 1);
  return true;
}
