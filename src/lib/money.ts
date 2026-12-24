const HOUR = 3_600_000;

/** Charged by the second and rounded to the nearest rupee. */
export function costFor(ms: number, hourlyRate: number) {
  return Math.round((ms / HOUR) * hourlyRate);
}

export function formatMoney(rupees: number) {
  return `₹${rupees.toLocaleString('en-IN')}`;
}

export function formatRate(hourlyRate: number) {
  return hourlyRate === 0 ? 'No charge' : `${formatMoney(hourlyRate)}/hour`;
}
