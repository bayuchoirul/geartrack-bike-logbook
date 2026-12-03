// public/js/domain/maintenance-forecast.js
import { WEAR_THRESHOLDS } from '../core/constants.js';
import { summarizeBikeComponents } from './component-wear.js';

/**
 * @typedef {import('../types/models.js').Bike} Bike
 * @typedef {import('../types/models.js').GearComponent} GearComponent
 * @typedef {import('../types/models.js').ActivityLog} ActivityLog
 * @typedef {import('../types/models.js').WearMetrics} WearMetrics
 * @typedef {import('../types/models.js').WearStatus} WearStatus
 */

/**
 * @typedef {Object} RideRate
 * @property {number} averageDailyKm
 * @property {number} totalKm
 * @property {number} windowDays
 * @property {number} activityCount
 */

/**
 * @typedef {Object} ServiceForecast
 * @property {string} id
 * @property {string} name
 * @property {string} category
 * @property {string} bikeId
 * @property {string} bikeName
 * @property {number} wearPercentage
 * @property {WearStatus} status
 * @property {number} kmToWarning
 * @property {number} kmToService
 * @property {number | null} daysToService
 * @property {string | null} estimatedServiceDate
 */

const MS_PER_DAY = 86400000;

/** @param {Date | string | number | undefined} value @returns {Date} */
function toDate(value) {
  if (value instanceof Date) return value;
  const parsed = new Date(value ?? Date.now());
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

/**
 * Menghitung rata-rata jarak harian dari aktivitas dalam jendela waktu terakhir.
 * @param {ActivityLog[]} activities
 * @param {{ windowDays?: number, now?: Date | string | number }} [options]
 * @returns {RideRate}
 */
export function calculateRideRate(activities, options = {}) {
  const windowDays = Math.max(1, Math.round(Number(options.windowDays) || 30));
  const now = toDate(options.now);
  const windowStartMs = now.getTime() - windowDays * MS_PER_DAY;

  const list = Array.isArray(activities) ? activities : [];
  let totalKm = 0;
  let activityCount = 0;

  for (const activity of list) {
    const distanceKm = Math.max(0, Number(activity.distanceKm) || 0);
    if (distanceKm <= 0) continue;

    const time = new Date(activity.date).getTime();
    if (!Number.isFinite(time) || time < windowStartMs || time > now.getTime()) continue;

    totalKm += distanceKm;
    activityCount += 1;
  }

  return {
    averageDailyKm: Number((totalKm / windowDays).toFixed(2)),
    totalKm: Number(totalKm.toFixed(2)),
    windowDays,
    activityCount,
  };
}

/**
 * Memperkirakan sisa jarak dan tanggal servis untuk satu komponen.
 * @param {WearMetrics} item
 * @param {{ averageDailyKm?: number, now?: Date | string | number }} [options]
 * @returns {ServiceForecast}
 */
export function forecastComponentService(item, options = {}) {
  const averageDailyKm = Math.max(0, Number(options.averageDailyKm) || 0);
  const now = toDate(options.now);

  const lifespanKm = Math.max(1, Number(item.lifespanKm) || 1);
  const distanceUsedKm = Math.max(0, Number(item.distanceUsedKm) || 0);
  const warningKm = (lifespanKm * WEAR_THRESHOLDS.WARNING) / 100;

  const kmToWarning = Number(Math.max(0, warningKm - distanceUsedKm).toFixed(2));
  const kmToService = Number(Math.max(0, Number(item.remainingKm) || 0).toFixed(2));

  const daysToService =
    averageDailyKm > 0 ? Math.ceil(kmToService / averageDailyKm) : null;

  const estimatedServiceDate =
    daysToService === null
      ? null
      : new Date(now.getTime() + daysToService * MS_PER_DAY).toISOString().slice(0, 10);

  return {
    id: item.id,
    name: item.name,
    category: item.category,
    bikeId: '',
    bikeName: item.bikeName ?? '',
    wearPercentage: Number(item.wearPercentage) || 0,
    status: item.status,
    kmToWarning,
    kmToService,
    daysToService,
    estimatedServiceDate,
  };
}

/** @type {Record<WearStatus, number>} */
const STATUS_RANK = { overdue: 0, critical: 1, warning: 2, good: 3 };

/**
 * @typedef {Object} MaintenanceForecastInput
 * @property {Bike[]} [bikes]
 * @property {GearComponent[]} [components]
 * @property {ActivityLog[]} [activities]
 * @property {string} [bikeId]
 * @property {number} [windowDays]
 * @property {number} [limit]
 * @property {Date | string | number} [now]
 */

/**
 * Menyusun daftar servis terdekat untuk seluruh armada aktif.
 * @param {MaintenanceForecastInput} [input]
 * @returns {{ items: ServiceForecast[], rate: RideRate }}
 */
export function buildMaintenanceForecast(input = {}) {
  const bikes = Array.isArray(input.bikes) ? input.bikes : [];
  const components = Array.isArray(input.components) ? input.components : [];
  const activities = Array.isArray(input.activities) ? input.activities : [];
  const windowDays = Math.max(1, Math.round(Number(input.windowDays) || 30));
  const limit = Math.max(0, Number(input.limit) || 0);
  const now = toDate(input.now);

  const targetBikes = bikes.filter(
    (bike) => !bike.isArchived && (!input.bikeId || bike.id === input.bikeId)
  );

  /** @type {ServiceForecast[]} */
  const items = [];
  let totalKm = 0;
  let activityCount = 0;

  for (const bike of targetBikes) {
    const bikeActivities = activities.filter((activity) => activity.bikeId === bike.id);
    const rate = calculateRideRate(bikeActivities, { windowDays, now });
    totalKm += rate.totalKm;
    activityCount += rate.activityCount;

    const bikeComponents = components.filter((component) => component.bikeId === bike.id);
    const summary = summarizeBikeComponents(
      bikeComponents,
      Number(bike.totalOdometerKm) || 0
    );

    for (const wearItem of summary.items) {
      items.push({
        ...forecastComponentService(wearItem, {
          averageDailyKm: rate.averageDailyKm,
          now,
        }),
        bikeId: bike.id,
        bikeName: bike.name,
      });
    }
  }

  items.sort((a, b) => {
    const rankDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
    if (rankDiff !== 0) return rankDiff;

    const aDays = a.daysToService ?? Number.POSITIVE_INFINITY;
    const bDays = b.daysToService ?? Number.POSITIVE_INFINITY;
    if (aDays !== bDays) return aDays - bDays;

    return b.wearPercentage - a.wearPercentage;
  });

  return {
    items: limit > 0 ? items.slice(0, limit) : items,
    rate: {
      averageDailyKm: Number((totalKm / windowDays).toFixed(2)),
      totalKm: Number(totalKm.toFixed(2)),
      windowDays,
      activityCount,
    },
  };
}
