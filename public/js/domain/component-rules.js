// public/js/domain/component-rules.js
import { WEAR_THRESHOLDS } from '../core/constants.js';

/**
 * @typedef {import('../types/models.js').Bike} Bike
 * @typedef {import('../types/models.js').GearComponent} GearComponent
 * @typedef {import('../types/models.js').LedgerEntry} LedgerEntry
 * @typedef {import('../types/models.js').WearStatus} WearStatus
 * @typedef {import('../services/telemetry-service.js').ComponentRule} ComponentRule
 */

/**
 * @typedef {Object} ComponentRuleRow
 * @property {ComponentRule} rule
 * @property {Bike} bike
 * @property {number} usedKm
 * @property {number} lifespanKm
 * @property {number} remainingKm
 * @property {number} wearPercentage
 * @property {WearStatus} status
 */

/**
 * @typedef {Object} ComponentRuleMatrixInput
 * @property {Bike[]} [bikes]
 * @property {GearComponent[]} [components]
 * @property {LedgerEntry[]} [entries]
 * @property {ComponentRule[]} [rules]
 * @property {string} [bikeId]
 * @property {string} [category]
 * @property {string} [query]
 */

/** @param {unknown} value @returns {string} */
function normalize(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase();
}

/**
 * Mencocokkan aturan komponen dengan teks bebas atau kategori terstruktur.
 * @param {ComponentRule} rule
 * @param {string} text
 * @param {string} [category]
 * @returns {boolean}
 */
function matchesRule(rule, text, category = '') {
  const haystack = normalize(text);
  const badgeLabel = normalize(rule.badgeLabel);

  if (badgeLabel !== '' && normalize(category) === badgeLabel) return true;
  if (!haystack) return false;

  const categoryName = normalize(rule.categoryName);
  return (
    (categoryName !== '' && haystack.includes(categoryName)) ||
    (badgeLabel !== '' && haystack === badgeLabel)
  );
}

/**
 * Menentukan status keausan memakai ambang batas milik aturan komponen.
 * @param {number} wearPercentage
 * @param {ComponentRule} rule
 * @returns {WearStatus}
 */
export function resolveRuleStatus(wearPercentage, rule) {
  const pct = Number(wearPercentage) || 0;
  const critThreshold = Number(rule.critThresholdPct) || WEAR_THRESHOLDS.CRITICAL;
  const warnThreshold = Number(rule.warnThresholdPct) || WEAR_THRESHOLDS.WARNING;

  if (pct >= WEAR_THRESHOLDS.OVERDUE) return 'overdue';
  if (pct >= critThreshold) return 'critical';
  if (pct >= warnThreshold) return 'warning';
  return 'good';
}

/**
 * Mencari odometer acuan: komponen terpasang, atau transaksi servis terakhir.
 * @param {ComponentRule} rule
 * @param {Bike} bike
 * @param {GearComponent[]} components
 * @param {LedgerEntry[]} entries
 * @returns {{ installedOdometerKm: number, lifespanKm: number }}
 */
function resolveBaseline(rule, bike, components, entries) {
  const matchedComponent = components.find(
    (component) =>
      !component.isArchived &&
      component.bikeId === bike.id &&
      matchesRule(rule, component.name, component.category)
  );

  const lastServiceEntry = entries
    .filter(
      (entry) =>
        entry.bikeId === bike.id && matchesRule(rule, entry.title, entry.category)
    )
    .sort((a, b) => Number(b.distanceKm ?? 0) - Number(a.distanceKm ?? 0))[0];

  const installedOdometerKm = matchedComponent
    ? Number(matchedComponent.installedOdometerKm ?? 0)
    : lastServiceEntry && lastServiceEntry.distanceKm !== null
      ? Number(lastServiceEntry.distanceKm)
      : 0;

  const lifespanKm = matchedComponent
    ? Number(matchedComponent.lifespanKm || rule.lifespanKm)
    : Number(rule.lifespanKm) || 0;

  return { installedOdometerKm, lifespanKm };
}

/**
 * Membangun matriks keausan komponen berbasis odometer sepeda dan component_rules.
 * @param {ComponentRuleMatrixInput} [input]
 * @returns {ComponentRuleRow[]}
 */
export function buildComponentRuleMatrix(input = {}) {
  const bikes = Array.isArray(input.bikes) ? input.bikes : [];
  const components = Array.isArray(input.components) ? input.components : [];
  const entries = Array.isArray(input.entries) ? input.entries : [];
  const rules = Array.isArray(input.rules) ? input.rules : [];

  const bikeFilter = normalize(input.bikeId);
  const categoryFilter = normalize(input.category);
  const query = normalize(input.query);

  /** @type {ComponentRuleRow[]} */
  const rows = [];

  for (const bike of bikes) {
    if (bike.isArchived) continue;
    if (bikeFilter && normalize(bike.id) !== bikeFilter) continue;

    const currentOdometerKm = Math.max(0, Number(bike.totalOdometerKm) || 0);

    for (const rule of rules) {
      if (
        categoryFilter &&
        normalize(rule.badgeLabel) !== categoryFilter &&
        normalize(rule.categoryName) !== categoryFilter
      ) {
        continue;
      }

      if (
        query &&
        !normalize(rule.categoryName).includes(query) &&
        !normalize(rule.badgeLabel).includes(query) &&
        !normalize(rule.description).includes(query) &&
        !normalize(bike.name).includes(query)
      ) {
        continue;
      }

      const { installedOdometerKm, lifespanKm } = resolveBaseline(
        rule,
        bike,
        components,
        entries
      );
      if (lifespanKm <= 0) continue;

      const usedKm = Math.max(0, currentOdometerKm - installedOdometerKm);
      const remainingKm = Math.max(0, lifespanKm - usedKm);
      const wearPercentage = Number(((usedKm / lifespanKm) * 100).toFixed(1));

      rows.push({
        rule,
        bike,
        usedKm: Number(usedKm.toFixed(2)),
        lifespanKm,
        remainingKm: Number(remainingKm.toFixed(2)),
        wearPercentage,
        status: resolveRuleStatus(wearPercentage, rule),
      });
    }
  }

  return rows.sort((a, b) => b.wearPercentage - a.wearPercentage);
}
