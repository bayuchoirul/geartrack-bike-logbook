// public/js/controllers/activities-controller.js
import { createPageController } from './app-controller.js';
import { formatNumber, t } from '../core/i18n.js';
import {
  buildMonthlyDistanceSeries,
  filterActivities,
  summarizeActivities,
} from '../domain/activity-history.js';
import {
  buildBikeOptions,
  escapeHtml,
  renderActivityHistory,
  renderMonthlyDistanceChart,
  renderSkeleton,
  renderStatCards,
} from '../ui/ui-bindings.js';
import { fetchUserActivities, fetchUserBikes } from '../services/telemetry-service.js';

/**
 * @typedef {import('../types/models.js').Bike} Bike
 * @typedef {import('../types/models.js').ActivityLog} ActivityLog
 * @typedef {import('./app-controller.js').UserSession} UserSession
 */

const ACTIVITY_LIMIT = 500;
const TREND_MONTHS = 6;

/** @type {readonly number[]} */
const PERIOD_OPTIONS = Object.freeze([30, 90, 365, 0]);

/**
 * @type {{
 *   bikes: Bike[],
 *   activities: ActivityLog[],
 *   selectedBikeId: string,
 *   periodDays: number,
 *   searchQuery: string
 * }}
 */
const state = {
  bikes: [],
  activities: [],
  selectedBikeId: '',
  periodDays: 90,
  searchQuery: '',
};

/** @returns {ActivityLog[]} */
function getFilteredActivities() {
  return filterActivities(state.activities, {
    bikeId: state.selectedBikeId,
    periodDays: state.periodDays,
    query: state.searchQuery,
  });
}

function renderBikeFilter() {
  const select = /** @type {HTMLSelectElement | null} */ (
    document.getElementById('activities-bike-filter')
  );
  if (!select) return;

  const activeBikes = state.bikes.filter((bike) => !bike.isArchived);
  select.innerHTML = buildBikeOptions(activeBikes, {
    selectedId: state.selectedBikeId,
    allLabelKey: 'dashboard.all_bikes',
  });
}

function renderPeriodFilter() {
  const select = /** @type {HTMLSelectElement | null} */ (
    document.getElementById('activities-period-filter')
  );
  if (!select) return;

  select.innerHTML = PERIOD_OPTIONS.map((days) => {
    const key = days === 0 ? 'activities.period_all' : `activities.period_${days}`;
    return `<option value="${days}" ${days === state.periodDays ? 'selected' : ''}>${escapeHtml(t(key))}</option>`;
  }).join('');
}

function render() {
  renderBikeFilter();
  renderPeriodFilter();

  const filtered = getFilteredActivities();
  const summary = summarizeActivities(filtered);

  renderStatCards(
    [
      {
        label: t('activities.kpi_rides'),
        value: formatNumber(summary.rideCount),
      },
      {
        label: t('activities.kpi_distance'),
        value: `${formatNumber(summary.totalDistanceKm, 1)} km`,
      },
      {
        label: t('activities.kpi_elevation'),
        value: `${formatNumber(summary.totalElevationM)} m`,
      },
      {
        label: t('activities.kpi_duration'),
        value: `${formatNumber(Math.round(summary.totalDurationMinutes / 60))} h`,
        valueClass: 'text-pink-400',
      },
    ],
    'activities-summary-cards'
  );

  renderMonthlyDistanceChart(
    buildMonthlyDistanceSeries(filtered, { months: TREND_MONTHS }),
    'activities-trend'
  );

  const avgBadge = document.getElementById('activities-avg-distance');
  if (avgBadge) {
    avgBadge.textContent =
      summary.rideCount > 0
        ? t('activities.avg_distance', { km: formatNumber(summary.averageDistanceKm, 1) })
        : '';
  }

  const countBadge = document.getElementById('activities-count');
  if (countBadge) {
    countBadge.textContent = t('activities.count', { count: filtered.length });
  }

  renderActivityHistory(filtered, {
    containerId: 'activities-list',
    bikeNames: new Map(state.bikes.map((bike) => [bike.id, bike.name])),
  });
}

/** @param {{ session: UserSession }} ctx */
function bindEvents({ session: _session }) {
  renderSkeleton('activities-summary-cards', { variant: 'stats' });
  renderSkeleton('activities-trend', { rows: 1 });
  renderSkeleton('activities-list', { rows: 4 });

  document.getElementById('activities-bike-filter')?.addEventListener('change', (event) => {
    const select = /** @type {HTMLSelectElement | null} */ (event.target);
    if (!select) return;
    state.selectedBikeId = select.value;
    render();
  });

  document.getElementById('activities-period-filter')?.addEventListener('change', (event) => {
    const select = /** @type {HTMLSelectElement | null} */ (event.target);
    if (!select) return;
    state.periodDays = Math.max(0, Number(select.value) || 0);
    render();
  });

  document.getElementById('activities-search')?.addEventListener('input', (event) => {
    const input = /** @type {HTMLInputElement | null} */ (event.target);
    if (!input) return;
    state.searchQuery = input.value;
    render();
  });
}

/** @param {{ session: UserSession }} ctx */
async function loadData({ session }) {
  const [bikes, activities] = await Promise.all([
    fetchUserBikes(session.user.id),
    fetchUserActivities(session.user.id, ACTIVITY_LIMIT),
  ]);

  state.bikes = bikes ?? [];
  state.activities = activities ?? [];
}

createPageController({ bindEvents, loadData, onRender: render });
