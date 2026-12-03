// public/js/domain/activity-history.js

/**
 * @typedef {import('../types/models.js').ActivityLog} ActivityLog
 * @typedef {import('../types/models.js').ActivitySummary} ActivitySummary
 * @typedef {import('../types/models.js').MonthlyDistancePoint} MonthlyDistancePoint
 */

const MS_PER_DAY = 86400000;

/** @param {number} value @returns {number} */
function round2(value) {
  return Number((Number(value) || 0).toFixed(2));
}

/** @param {Date | string | number | undefined} value @returns {Date} */
function toDate(value) {
  if (value instanceof Date) return value;
  const parsed = new Date(value ?? Date.now());
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

/** @param {string | undefined} value @returns {number} */
function timeOf(value) {
  const parsed = new Date(value ?? '').getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

/** @param {string | undefined} value @returns {string} */
function monthKeyOf(value) {
  const raw = String(value ?? '');
  const direct = raw.slice(0, 7);
  if (/^\d{4}-\d{2}$/.test(direct)) return direct;

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return '';
  return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Menyaring riwayat aktivitas berdasarkan sepeda, rentang hari, dan kata kunci.
 * @param {ActivityLog[]} activities
 * @param {{ bikeId?: string, periodDays?: number, query?: string, now?: Date | string | number }} [options]
 * @returns {ActivityLog[]}
 */
export function filterActivities(activities, options = {}) {
  const list = Array.isArray(activities) ? activities : [];
  const bikeId = String(options.bikeId ?? '').trim();
  const query = String(options.query ?? '').trim().toLowerCase();
  const periodDays = Math.max(0, Math.round(Number(options.periodDays) || 0));
  const now = toDate(options.now);
  const windowStartMs = periodDays > 0 ? now.getTime() - periodDays * MS_PER_DAY : null;

  return list
    .filter((activity) => {
      if (bikeId && activity.bikeId !== bikeId) return false;

      if (windowStartMs !== null) {
        const time = timeOf(activity.date);
        if (time < windowStartMs || time > now.getTime()) return false;
      }

      if (query) {
        const haystack = `${activity.title ?? ''} ${activity.notes ?? ''} ${activity.bikeName ?? ''}`
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    })
    .sort((a, b) => timeOf(b.date) - timeOf(a.date));
}

/**
 * Merangkum statistik dari daftar aktivitas yang sudah difilter.
 * @param {ActivityLog[]} activities
 * @returns {ActivitySummary}
 */
export function summarizeActivities(activities) {
  const list = Array.isArray(activities) ? activities : [];
  let totalDistanceKm = 0;
  let totalElevationM = 0;
  let totalDurationMinutes = 0;
  let longestRideKm = 0;

  for (const activity of list) {
    const distanceKm = Math.max(0, Number(activity.distanceKm) || 0);
    totalDistanceKm += distanceKm;
    totalElevationM += Math.max(0, Number(activity.elevationGainM) || 0);
    totalDurationMinutes += Math.max(0, Number(activity.durationMinutes) || 0);
    if (distanceKm > longestRideKm) longestRideKm = distanceKm;
  }

  const rideCount = list.length;

  return {
    rideCount,
    totalDistanceKm: round2(totalDistanceKm),
    totalElevationM: Math.round(totalElevationM),
    totalDurationMinutes: Math.round(totalDurationMinutes),
    averageDistanceKm: rideCount > 0 ? round2(totalDistanceKm / rideCount) : 0,
    longestRideKm: round2(longestRideKm),
  };
}

/**
 * Menyusun deret jarak tempuh per bulan (terlama ke terbaru) untuk grafik tren.
 * @param {ActivityLog[]} activities
 * @param {{ months?: number, now?: Date | string | number }} [options]
 * @returns {MonthlyDistancePoint[]}
 */
export function buildMonthlyDistanceSeries(activities, options = {}) {
  const months = Math.max(1, Math.round(Number(options.months) || 6));
  const now = toDate(options.now);
  const list = Array.isArray(activities) ? activities : [];

  /** @type {string[]} */
  const keys = [];
  /** @type {Map<string, MonthlyDistancePoint>} */
  const buckets = new Map();

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const key = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, '0')}`;
    keys.push(key);
    buckets.set(key, { month: key, distanceKm: 0, rideCount: 0 });
  }

  for (const activity of list) {
    const bucket = buckets.get(monthKeyOf(activity.date));
    if (!bucket) continue;
    bucket.distanceKm += Math.max(0, Number(activity.distanceKm) || 0);
    bucket.rideCount += 1;
  }

  return keys.map((key) => {
    const bucket = /** @type {MonthlyDistancePoint} */ (buckets.get(key));
    return { ...bucket, distanceKm: round2(bucket.distanceKm) };
  });
}
