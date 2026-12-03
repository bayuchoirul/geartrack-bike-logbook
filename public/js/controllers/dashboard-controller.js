// public/js/controllers/dashboard-controller.js
import { createPageController } from './app-controller.js';
import { formatCurrency, formatNumber, t } from '../core/i18n.js';
import { FEATURES } from '../core/constants.js';
import { summarizeBikeComponents } from '../domain/component-wear.js';
import { summarizeMaintenanceLedger } from '../domain/maintenance-ledger.js';
import { buildMaintenanceForecast } from '../domain/maintenance-forecast.js';
import {
  buildBikeOptions,
  escapeHtml,
  formatDate,
  renderServiceForecast,
  renderSkeleton,
  renderStatCards,
  renderWearCards,
  setButtonLoading,
  showToast,
} from '../ui/ui-bindings.js';
import { fetchDashboardSnapshot } from '../services/telemetry-service.js';

/**
 * @typedef {import('../types/models.js').Bike} Bike
 * @typedef {import('../types/models.js').GearComponent} GearComponent
 * @typedef {import('../types/models.js').ActivityLog} ActivityLog
 * @typedef {import('../types/models.js').LedgerEntry} LedgerEntry
 * @typedef {import('../types/models.js').WearMetrics} WearMetrics
 * @typedef {import('./app-controller.js').UserSession} UserSession
 */

/** @type {{ bikes: Bike[], components: GearComponent[], activities: ActivityLog[], ledgerEntries: LedgerEntry[], selectedBikeId: string }} */
const state = {
  bikes: [],
  components: [],
  activities: [],
  ledgerEntries: [],
  selectedBikeId: '',
};

/** @returns {WearMetrics[]} */
function getAggregatedWearItems() {
  const targetBikes = state.selectedBikeId
    ? state.bikes.filter((bike) => bike.id === state.selectedBikeId)
    : state.bikes.filter((bike) => !bike.isArchived);

  /** @type {WearMetrics[]} */
  const items = [];
  for (const bike of targetBikes) {
    const bikeComponents = state.components.filter((component) => component.bikeId === bike.id);
    const summary = summarizeBikeComponents(bikeComponents, Number(bike.totalOdometerKm) || 0);
    for (const item of summary.items) {
      items.push({ ...item, bikeName: bike.name });
    }
  }
  return items.sort((a, b) => b.wearPercentage - a.wearPercentage);
}

function render() {
  const filterSelect = /** @type {HTMLSelectElement | null} */ (
    document.getElementById('dashboard-bike-filter')
  );
  if (filterSelect) {
    filterSelect.innerHTML = buildBikeOptions(state.bikes, {
      selectedId: state.selectedBikeId,
      allLabelKey: 'dashboard.all_bikes',
    });
  }

  const targetBikes = state.selectedBikeId
    ? state.bikes.filter((bike) => bike.id === state.selectedBikeId)
    : state.bikes.filter((bike) => !bike.isArchived);

  const totalDistanceKm = targetBikes.reduce(
    (sum, bike) => sum + (Number(bike.totalOdometerKm) || 0),
    0
  );
  const filteredActivities = state.selectedBikeId
    ? state.activities.filter((activity) => activity.bikeId === state.selectedBikeId)
    : state.activities;

  const wearItems = getAggregatedWearItems();
  const attentionCount = wearItems.filter((item) => item.needsAttention).length;
  const ledgerSummary = summarizeMaintenanceLedger(
    state.ledgerEntries,
    totalDistanceKm,
    state.selectedBikeId ? { bikeId: state.selectedBikeId } : {}
  );

  renderStatCards(
    [
      {
        label: t('dashboard.kpi_distance'),
        value: `${formatNumber(totalDistanceKm, 1)} km`,
      },
      { label: t('dashboard.kpi_rides'), value: formatNumber(filteredActivities.length) },
      {
        label: t('dashboard.kpi_attention'),
        value: formatNumber(attentionCount),
        valueClass: attentionCount > 0 ? 'text-amber-400' : 'text-emerald-400',
      },
      {
        label: t('dashboard.kpi_cost_km'),
        value:
          ledgerSummary.costPerKm === null
            ? '—'
            : `${formatCurrency(ledgerSummary.costPerKm)}/km`,
        valueClass: 'text-pink-400',
      },
    ],
    'dashboard-kpi-grid'
  );

  renderWearCards(wearItems, {
    containerId: 'dashboard-wear-list',
    limit: 5,
    showBikeName: !state.selectedBikeId,
    actions: false,
  });

  const forecast = buildMaintenanceForecast({
    bikes: state.bikes,
    components: state.components,
    activities: state.activities,
    bikeId: state.selectedBikeId,
    limit: 4,
  });
  renderServiceForecast(forecast.items, { containerId: 'dashboard-forecast-list' });

  const rateBadge = document.getElementById('dashboard-forecast-rate');
  if (rateBadge) {
    rateBadge.textContent =
      forecast.rate.activityCount > 0
        ? t('dashboard.forecast_rate', {
            km: formatNumber(forecast.rate.averageDailyKm, 1),
            days: forecast.rate.windowDays,
          })
        : '';
  }

  const recentEl = document.getElementById('dashboard-recent-activities');
  if (recentEl) {
    const bikeNames = new Map(state.bikes.map((bike) => [bike.id, bike.name]));
    const recent = filteredActivities.slice(0, 6);
    recentEl.innerHTML =
      recent.length === 0
        ? `<div class="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center text-sm text-slate-400">${escapeHtml(t('common.empty'))}</div>`
        : `<div class="space-y-2.5">${recent
            .map((activity) => {
              const bikeName = activity.bikeName || bikeNames.get(activity.bikeId) || '';
              return `
            <article class="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <h3 class="text-sm font-medium text-white truncate">${escapeHtml(activity.title)}</h3>
                <div class="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                  <span>${formatDate(activity.date)}</span>
                  ${bikeName ? `<span>•</span><span class="truncate">${escapeHtml(bikeName)}</span>` : ''}
                </div>
              </div>
              <span class="shrink-0 text-sm font-bold tabular-nums text-pink-400">+${formatNumber(activity.distanceKm, 1)} km</span>
            </article>`;
            })
            .join('')}</div>`;
  }
}

/** @param {{ session: UserSession }} ctx */
function bindEvents({ session }) {
  renderSkeleton('dashboard-kpi-grid', { variant: 'stats' });
  renderSkeleton('dashboard-forecast-list', { rows: 2 });
  renderSkeleton('dashboard-wear-list', { rows: 3 });
  renderSkeleton('dashboard-recent-activities', { rows: 3 });

  document.getElementById('dashboard-bike-filter')?.addEventListener('change', (e) => {
    const select = /** @type {HTMLSelectElement | null} */ (e.target);
    if (!select) return;
    state.selectedBikeId = select.value;
    render();
  });

  const syncBtn = document.getElementById('btn-sync-strava');
  if (syncBtn) {
    syncBtn.classList.toggle('hidden', !FEATURES.STRAVA_SYNC);

    if (FEATURES.STRAVA_SYNC) {
      syncBtn.addEventListener('click', async () => {
        setButtonLoading(syncBtn, true, 'common.sync_strava');
        try {
          const res = await fetch('/api/strava/sync', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.access_token}`,
            },
          });
          const payload = await res.json();
          if (!res.ok || payload?.ok === false) throw new Error(payload?.error?.message);

          showToast(t('dashboard.sync_success', { count: payload?.syncedCount ?? 0 }), 'success');
          await loadData({ session });
          render();
        } catch {
          showToast(t('common.error_generic'), 'error');
        } finally {
          setButtonLoading(syncBtn, false, 'common.sync_strava');
        }
      });
    }
  }
}

/** @param {{ session: UserSession }} ctx */
async function loadData({ session }) {
  const snapshot = await fetchDashboardSnapshot(session.user.id);
  state.bikes = snapshot.bikes ?? [];
  state.components = snapshot.components ?? [];
  state.activities = snapshot.activities ?? [];
  state.ledgerEntries = snapshot.ledgerEntries ?? [];
}

createPageController({ bindEvents, loadData, onRender: render });
