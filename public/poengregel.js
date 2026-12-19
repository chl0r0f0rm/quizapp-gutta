// Brukes av både serveren (som bestemmer) og skjermene (som viser verdien synke).
// bruktMs = tida fra svarknappene åpnet til laget svarte.
export function verdi({ maks, minst, fullMs }, bruktMs) {
  const igjen = 1 - Math.min(1, Math.max(0, bruktMs) / fullMs);
  return Math.round((minst + (maks - minst) * igjen) / 5) * 5;
}
