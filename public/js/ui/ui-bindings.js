// public/js/ui/ui-bindings.js
import { formatCurrency, formatDuration, formatNumber, getLang, t } from '../core/i18n.js';
import { COMPONENT_CATEGORIES, getWearStatus, STATUS_STYLES } from '../core/constants.js';

/**
 * @typedef {import('../types/models.js').Bike} Bike
 * @typedef {import('../types/models.js').WearMetrics} WearMetrics
 * @typedef {import('../types/models.js').LedgerSummary} LedgerSummary
 * @typedef {import('../types/models.js').LedgerEntry} LedgerEntry
 * @typedef {import('../types/models.js').ActivityLog} ActivityLog
 * @typedef {import('../types/models.js').MonthlyDistancePoint} MonthlyDistancePoint
 */

/** @param {unknown} raw @returns {string} */
export function escapeHtml(raw) {
  return String(raw ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** @param {string} isoDate @returns {string} */
export function formatDate(isoDate) {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return escapeHtml(isoDate);

  const locale = getLang() === 'id' ? 'id-ID' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

/** @param {string} [messageKey] @returns {string} */
function buildEmptyState(messageKey = 'common.empty') {
  return `
    <div class="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
      <p class="text-sm text-slate-400">${escapeHtml(t(messageKey))}</p>
    </div>
  `;
}

/**
 * @param {HTMLElement | null} button
 * @param {boolean} isLoading
 * @param {string} [defaultLabelKey]
 */
export function setButtonLoading(button, isLoading, defaultLabelKey = 'common.save') {
  if (!button) return;
  if ('disabled' in button) {
    /** @type {HTMLButtonElement} */ (button).disabled = isLoading;
  }
  button.classList.toggle('opacity-60', isLoading);
  button.classList.toggle('cursor-not-allowed', isLoading);
  button.textContent = isLoading ? t('common.loading') : t(defaultLabelKey);
}

/**
 * @param {string} message
 * @param {'success' | 'error' | 'info'} [type]
 */
export function showToast(message, type = 'info') {
  const existing = document.getElementById('geartrack-toast');
  if (existing) existing.remove();

  const palette = {
    success: 'border-emerald-500/40 bg-slate-900 text-emerald-300',
    error: 'border-rose-500/40 bg-slate-900 text-rose-300',
    info: 'border-pink-500/40 bg-slate-900 text-slate-100',
  };

  const toast = document.createElement('div');
  toast.id = 'geartrack-toast';
  toast.className = [
    'fixed z-50 left-4 right-4 bottom-20 md:left-auto md:right-6 md:bottom-6 md:w-96',
    'rounded-xl border px-4 py-3 text-sm font-medium shadow-xl backdrop-blur transition-opacity',
    palette[type] ?? palette.info,
  ].join(' ');
  toast.textContent = message;

  document.body.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('opacity-0');
    setTimeout(() => toast.remove(), 250);
  }, 3000);
}

/**
 * @param {number} count
 * @param {string} [elementId]
 */
export function updateAttentionBadge(count, elementId = 'attention-badge') {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = formatNumber(count);
  el.classList.toggle('hidden', count <= 0);
}

/**
 * @param {Bike[]} bikes
 * @param {string} [selectedBikeId]
 * @param {string} [containerId]
 */
export function renderBikeCards(bikes, selectedBikeId = '', containerId = 'bike-list') {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!Array.isArray(bikes) || bikes.length === 0) {
    container.innerHTML = buildEmptyState();
    return;
  }

  const cardsHtml = bikes
    .map((bike) => {
      const isSelected = bike.id === selectedBikeId;
      const borderClass = isSelected
        ? 'border-pink-500 ring-1 ring-pink-500/40'
        : 'border-slate-800 hover:border-slate-700';

      return `
        <article
          data-bike-id="${escapeHtml(bike.id)}"
          class="rounded-2xl border ${borderClass} bg-slate-900/80 p-4 transition flex flex-col justify-between gap-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="text-base font-semibold text-white">${escapeHtml(bike.name)}</h3>
              <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(bike.brandModel || '')}</p>
            </div>
            <span class="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium bg-slate-800 text-slate-300">
              ${escapeHtml(t(bike.isArchived ? 'garage.archived' : 'garage.active'))}
            </span>
          </div>

          <div class="flex items-end justify-between border-t border-slate-800/80 pt-3">
            <div>
              <span class="block text-[11px] uppercase tracking-wider text-slate-400">
                ${escapeHtml(t('garage.odometer'))}
              </span>
              <span class="text-lg font-bold tabular-nums text-white">
                ${formatNumber(bike.totalOdometerKm, 1)} km
              </span>
            </div>

            <div class="flex items-center gap-1.5">
              <button
                type="button"
                data-action="edit-bike"
                data-id="${escapeHtml(bike.id)}"
                class="inline-flex min-h-9 items-center rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800">
                ${escapeHtml(t('common.edit'))}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  container.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${cardsHtml}</div>`;
}

/**
 * @typedef {Object} WearCardsOptions
 * @property {string} [containerId]
 * @property {number} [limit]
 * @property {boolean} [showBikeName]
 * @property {boolean} [actions]
 */

/**
 * Merender kartu keausan komponen. Dipakai bersama oleh dasbor dan garasi.
 * @param {WearMetrics[]} items
 * @param {WearCardsOptions} [options]
 */
export function renderWearCards(items, options = {}) {
  const {
    containerId = 'component-wear-list',
    limit = 0,
    showBikeName = false,
    actions = true,
  } = options;

  const container = document.getElementById(containerId);
  if (!container) return;

  const list = Array.isArray(items) ? items : [];
  const visible = limit > 0 ? list.slice(0, limit) : list;

  if (visible.length === 0) {
    container.innerHTML = buildEmptyState();
    return;
  }

  const cardsHtml = visible
    .map((item) => {
      const status = item.status || getWearStatus(item.wearPercentage);
      const style = STATUS_STYLES[status] ?? STATUS_STYLES.good;
      const barWidth = Math.min(100, Math.max(0, Number(item.wearPercentage) || 0));

      return `
        <article class="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 flex flex-col gap-3">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <span class="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                ${escapeHtml(item.category)}
                ${showBikeName && item.bikeName ? ` · ${escapeHtml(item.bikeName)}` : ''}
              </span>
              <h4 class="text-sm font-semibold text-white truncate">${escapeHtml(item.name)}</h4>
            </div>
            <span class="shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badgeClass}">
              ${escapeHtml(t(style.i18nKey))} · ${formatNumber(item.wearPercentage, 0)}%
            </span>
          </div>

          <div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
            <div class="h-full rounded-full transition-all duration-300 ${style.barClass}" style="width: ${barWidth}%"></div>
          </div>

          <div class="flex items-center justify-between text-xs text-slate-400 tabular-nums">
            <span>${escapeHtml(t('garage.used', { km: formatNumber(item.distanceUsedKm, 0) }))}</span>
            <span class="font-medium text-slate-200">
              ${escapeHtml(t('garage.remaining', { km: formatNumber(item.remainingKm, 0) }))}
            </span>
          </div>

          ${
            actions
              ? `<div class="flex items-center justify-end gap-2 border-t border-slate-800/80 pt-2.5">
            <button
              type="button"
              data-action="edit-component"
              data-id="${escapeHtml(item.id)}"
              class="inline-flex min-h-9 items-center rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800">
              ${escapeHtml(t('common.edit'))}
            </button>
            <button
              type="button"
              data-action="delete-component"
              data-id="${escapeHtml(item.id)}"
              class="inline-flex min-h-9 items-center rounded-lg border border-rose-500/30 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10">
              ${escapeHtml(t('common.delete'))}
            </button>
          </div>`
              : ''
          }
        </article>
      `;
    })
    .join('');

  container.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${cardsHtml}</div>`;
}

/**
 * @param {WearMetrics[]} items
 * @param {string} [containerId]
 */
export function renderComponentWearList(items, containerId = 'component-wear-list') {
  renderWearCards(items, { containerId, actions: true });
}

/**
 * @typedef {Object} StatCardMetric
 * @property {string} label
 * @property {string} value
 * @property {string} [valueClass]
 */

/**
 * Merender grid kartu metrik ringkasan.
 * @param {StatCardMetric[]} metrics
 * @param {string} [containerId]
 */
export function renderStatCards(metrics, containerId = 'ledger-summary-cards') {
  const container = document.getElementById(containerId);
  if (!container || !Array.isArray(metrics) || metrics.length === 0) return;

  container.innerHTML = `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
      ${metrics
        .map(
          (metric) => `
        <article class="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <span class="block text-xs text-slate-400">${escapeHtml(metric.label)}</span>
          <strong class="mt-1.5 block text-lg md:text-2xl font-bold tabular-nums truncate ${metric.valueClass ?? 'text-white'}">
            ${escapeHtml(metric.value)}
          </strong>
        </article>`
        )
        .join('')}
    </div>
  `;
}

/**
 * Mengisi opsi kategori komponen dari konstanta tunggal COMPONENT_CATEGORIES.
 * @param {string} selectId
 * @param {string} [allLabelKey]
 */
export function populateCategoryOptions(selectId, allLabelKey = '') {
  const select = /** @type {HTMLSelectElement | null} */ (document.getElementById(selectId));
  if (!select) return;

  const currentValue = select.value;
  select.innerHTML = [
    allLabelKey ? `<option value="">${escapeHtml(t(allLabelKey))}</option>` : '',
    ...COMPONENT_CATEGORIES.map(
      (category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`
    ),
  ].join('');

  if (currentValue) select.value = currentValue;
}

/**
 * Menyusun opsi <option> sepeda dari satu sumber data untuk semua halaman.
 * @param {Bike[]} bikes
 * @param {{ selectedId?: string, allLabelKey?: string, includeArchived?: boolean }} [options]
 * @returns {string}
 */
export function buildBikeOptions(bikes, options = {}) {
  const { selectedId = '', allLabelKey = '', includeArchived = false } = options;
  const list = (Array.isArray(bikes) ? bikes : []).filter(
    (bike) => includeArchived || !bike.isArchived
  );

  const head = allLabelKey ? `<option value="">${escapeHtml(t(allLabelKey))}</option>` : '';

  return (
    head +
    list
      .map(
        (bike) =>
          `<option value="${escapeHtml(bike.id)}" ${bike.id === selectedId ? 'selected' : ''}>${escapeHtml(bike.name)}</option>`
      )
      .join('')
  );
}

/**
 * Mengisi nilai field form berdasarkan atribut `name`.
 * @param {HTMLFormElement | null} form
 * @param {string} name
 * @param {string | number | null | undefined} value
 */
export function setFormFieldValue(form, name, value) {
  if (!form) return;
  const field = /** @type {HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null} */ (
    form.elements.namedItem(name)
  );
  if (field) field.value = value === null || value === undefined ? '' : String(value);
}

/**
 * @param {LedgerSummary} summary
 * @param {string} [containerId]
 */
export function renderLedgerSummaryCards(summary, containerId = 'ledger-summary-cards') {
  if (!summary) return;

  const costPerKmText =
    summary.costPerKm === null ? '—' : `${formatCurrency(summary.costPerKm)}/km`;

  renderStatCards(
    [
      { label: t('ledger.total_cost'), value: formatCurrency(summary.totalCost) },
      { label: t('ledger.cost_per_km'), value: costPerKmText, valueClass: 'text-pink-400' },
      { label: t('ledger.entries'), value: formatNumber(summary.entryCount) },
      { label: t('ledger.avg_cost'), value: formatCurrency(summary.averageCostPerEntry) },
    ],
    containerId
  );
}

/**
 * @param {LedgerEntry[]} entries
 * @param {string} [containerId]
 */
export function renderLedgerRecords(entries, containerId = 'ledger-records') {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!Array.isArray(entries) || entries.length === 0) {
    container.innerHTML = buildEmptyState();
    return;
  }

  const mobileCardsHtml = entries
    .map(
      (entry) => `
      <article class="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2 text-xs text-slate-400">
              <span>${formatDate(entry.date)}</span>
              <span>•</span>
              <span class="rounded-md bg-slate-800 px-2 py-0.5 text-slate-300">
                ${escapeHtml(entry.category)}
              </span>
            </div>
            <h4 class="mt-1 text-sm font-semibold text-white truncate">${escapeHtml(entry.title)}</h4>
            <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(entry.bikeName || '')}</p>
          </div>
          <div class="text-right shrink-0 tabular-nums">
            <span class="block text-sm font-bold text-pink-400">
              ${formatCurrency(entry.cost)}
            </span>
            ${
              entry.distanceKm
                ? `<span class="text-xs text-slate-400">${formatNumber(entry.distanceKm, 1)} km</span>`
                : ''
            }
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 border-t border-slate-800/80 pt-2.5">
          <button
            type="button"
            data-action="edit-entry"
            data-id="${escapeHtml(entry.id)}"
            class="inline-flex min-h-9 items-center rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800">
            ${escapeHtml(t('common.edit'))}
          </button>
          <button
            type="button"
            data-action="delete-entry"
            data-id="${escapeHtml(entry.id)}"
            class="inline-flex min-h-9 items-center rounded-lg border border-rose-500/30 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10">
            ${escapeHtml(t('common.delete'))}
          </button>
        </div>
      </article>
    `
    )
    .join('');

  const desktopRowsHtml = entries
    .map(
      (entry) => `
      <tr class="border-b border-slate-800/80 hover:bg-slate-800/40 transition">
        <td class="py-3.5 px-4 text-xs text-slate-300 whitespace-nowrap">${formatDate(entry.date)}</td>
        <td class="py-3.5 px-4">
          <div class="text-sm font-medium text-white">${escapeHtml(entry.title)}</div>
          <div class="text-xs text-slate-400">${escapeHtml(entry.bikeName || '')}</div>
        </td>
        <td class="py-3.5 px-4 whitespace-nowrap">
          <span class="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300">
            ${escapeHtml(entry.category)}
          </span>
        </td>
        <td class="py-3.5 px-4 text-right text-sm tabular-nums text-slate-300 whitespace-nowrap">
          ${entry.distanceKm ? `${formatNumber(entry.distanceKm, 1)} km` : '—'}
        </td>
        <td class="py-3.5 px-4 text-right text-sm font-semibold tabular-nums text-pink-400 whitespace-nowrap">
          ${formatCurrency(entry.cost)}
        </td>
        <td class="py-3.5 px-4 text-right whitespace-nowrap">
          <div class="inline-flex items-center gap-1.5">
            <button
              type="button"
              data-action="edit-entry"
              data-id="${escapeHtml(entry.id)}"
              class="inline-flex min-h-9 items-center rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800">
              ${escapeHtml(t('common.edit'))}
            </button>
            <button
              type="button"
              data-action="delete-entry"
              data-id="${escapeHtml(entry.id)}"
              class="inline-flex min-h-9 items-center rounded-lg border border-rose-500/30 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10">
              ${escapeHtml(t('common.delete'))}
            </button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');

  container.innerHTML = `
    <div class="space-y-3 md:hidden">
      ${mobileCardsHtml}
    </div>

    <div class="hidden md:block overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/80">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b border-slate-800 bg-slate-900 text-xs uppercase tracking-wider text-slate-400">
            <th class="py-3 px-4 font-semibold">${escapeHtml(t('ledger.col_date'))}</th>
            <th class="py-3 px-4 font-semibold">${escapeHtml(t('ledger.col_item'))}</th>
            <th class="py-3 px-4 font-semibold">${escapeHtml(t('ledger.col_category'))}</th>
            <th class="py-3 px-4 font-semibold text-right">${escapeHtml(t('ledger.col_distance'))}</th>
            <th class="py-3 px-4 font-semibold text-right">${escapeHtml(t('ledger.col_cost'))}</th>
            <th class="py-3 px-4 font-semibold text-right">${escapeHtml(t('ledger.col_actions'))}</th>
          </tr>
        </thead>
        <tbody>${desktopRowsHtml}</tbody>
      </table>
    </div>
  `;
}

/**
 * @typedef {import('../domain/maintenance-forecast.js').ServiceForecast} ServiceForecast
 */

/**
 * Merender daftar perkiraan servis terdekat.
 * @param {ServiceForecast[]} items
 * @param {{ containerId?: string, limit?: number }} [options]
 */
export function renderServiceForecast(items, options = {}) {
  const { containerId = 'dashboard-forecast-list', limit = 0 } = options;
  const container = document.getElementById(containerId);
  if (!container) return;

  const list = Array.isArray(items) ? items : [];
  const visible = limit > 0 ? list.slice(0, limit) : list;

  if (visible.length === 0) {
    container.innerHTML = buildEmptyState();
    return;
  }

  const cardsHtml = visible
    .map((item) => {
      const style = STATUS_STYLES[item.status] ?? STATUS_STYLES.good;
      const etaText =
        item.daysToService !== null && item.estimatedServiceDate
          ? `${t('forecast.due_in', { days: formatNumber(item.daysToService) })} · ${formatDate(item.estimatedServiceDate)}`
          : t('forecast.no_rate');

      return `
        <article class="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-2.5">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <span class="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                ${escapeHtml(item.category)}${item.bikeName ? ` · ${escapeHtml(item.bikeName)}` : ''}
              </span>
              <h4 class="text-sm font-semibold text-white truncate">${escapeHtml(item.name)}</h4>
            </div>
            <span class="shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badgeClass}">
              ${escapeHtml(t(style.i18nKey))} · ${formatNumber(item.wearPercentage, 0)}%
            </span>
          </div>

          <div class="flex items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
            <span>${escapeHtml(t('garage.remaining', { km: formatNumber(item.kmToService, 0) }))}</span>
            <span class="font-medium text-slate-200 truncate">${escapeHtml(etaText)}</span>
          </div>
        </article>
      `;
    })
    .join('');

  container.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">${cardsHtml}</div>`;
}

/**
 * Merender riwayat aktivitas dalam bentuk kartu (mobile) dan tabel (desktop).
 * @param {ActivityLog[]} activities
 * @param {{ containerId?: string, bikeNames?: Map<string, string> }} [options]
 */
export function renderActivityHistory(activities, options = {}) {
  const { containerId = 'activities-list', bikeNames = new Map() } = options;
  const container = document.getElementById(containerId);
  if (!container) return;

  const list = Array.isArray(activities) ? activities : [];
  if (list.length === 0) {
    container.innerHTML = buildEmptyState();
    return;
  }

  /** @param {ActivityLog} activity @returns {string} */
  const bikeNameOf = (activity) =>
    activity.bikeName || bikeNames.get(activity.bikeId) || '';

  const mobileCardsHtml = list
    .map(
      (activity) => `
      <article class="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-2.5">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2 text-xs text-slate-400">
              <span>${formatDate(activity.date)}</span>
              ${
                bikeNameOf(activity)
                  ? `<span>•</span><span class="truncate">${escapeHtml(bikeNameOf(activity))}</span>`
                  : ''
              }
            </div>
            <h4 class="mt-1 text-sm font-semibold text-white truncate">${escapeHtml(activity.title)}</h4>
          </div>
          <span class="shrink-0 text-sm font-bold tabular-nums text-pink-400">
            ${formatNumber(activity.distanceKm, 1)} km
          </span>
        </div>

        <div class="flex items-center gap-4 text-xs text-slate-400 tabular-nums">
          <span>${escapeHtml(formatDuration(activity.durationMinutes))}</span>
          <span>↑ ${formatNumber(activity.elevationGainM)} m</span>
        </div>
      </article>
    `
    )
    .join('');

  const desktopRowsHtml = list
    .map(
      (activity) => `
      <tr class="border-b border-slate-800/80 hover:bg-slate-800/40 transition">
        <td class="py-3.5 px-4 text-xs text-slate-300 whitespace-nowrap">${formatDate(activity.date)}</td>
        <td class="py-3.5 px-4">
          <div class="text-sm font-medium text-white">${escapeHtml(activity.title)}</div>
          <div class="text-xs text-slate-400">${escapeHtml(bikeNameOf(activity))}</div>
        </td>
        <td class="py-3.5 px-4 text-right text-sm font-semibold tabular-nums text-pink-400 whitespace-nowrap">
          ${formatNumber(activity.distanceKm, 1)} km
        </td>
        <td class="py-3.5 px-4 text-right text-sm tabular-nums text-slate-300 whitespace-nowrap">
          ${escapeHtml(formatDuration(activity.durationMinutes))}
        </td>
        <td class="py-3.5 px-4 text-right text-sm tabular-nums text-slate-300 whitespace-nowrap">
          ${formatNumber(activity.elevationGainM)} m
        </td>
      </tr>
    `
    )
    .join('');

  container.innerHTML = `
    <div class="space-y-3 md:hidden">
      ${mobileCardsHtml}
    </div>

    <div class="hidden md:block overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/80">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b border-slate-800 bg-slate-900 text-xs uppercase tracking-wider text-slate-400">
            <th class="py-3 px-4 font-semibold">${escapeHtml(t('activities.col_date'))}</th>
            <th class="py-3 px-4 font-semibold">${escapeHtml(t('activities.col_title'))}</th>
            <th class="py-3 px-4 font-semibold text-right">${escapeHtml(t('activities.col_distance'))}</th>
            <th class="py-3 px-4 font-semibold text-right">${escapeHtml(t('activities.col_duration'))}</th>
            <th class="py-3 px-4 font-semibold text-right">${escapeHtml(t('activities.col_elevation'))}</th>
          </tr>
        </thead>
        <tbody>${desktopRowsHtml}</tbody>
      </table>
    </div>
  `;
}

/**
 * Merender grafik batang jarak tempuh per bulan.
 * @param {MonthlyDistancePoint[]} series
 * @param {string} [containerId]
 */
export function renderMonthlyDistanceChart(series, containerId = 'activities-trend') {
  const container = document.getElementById(containerId);
  if (!container) return;

  const points = Array.isArray(series) ? series : [];
  if (points.length === 0) {
    container.innerHTML = buildEmptyState();
    return;
  }

  const maxKm = Math.max(...points.map((point) => Number(point.distanceKm) || 0), 1);
  const locale = getLang() === 'id' ? 'id-ID' : 'en-US';

  const barsHtml = points
    .map((point) => {
      const distanceKm = Number(point.distanceKm) || 0;
      const height = Math.max(3, Math.round((distanceKm / maxKm) * 82));
      const monthLabel = new Intl.DateTimeFormat(locale, { month: 'short' }).format(
        new Date(`${point.month}-01T00:00:00Z`)
      );

      return `
        <div class="flex-1 min-w-0 flex flex-col items-center justify-end gap-1.5 h-full">
          <span class="text-[10px] font-medium tabular-nums text-slate-300">
            ${distanceKm > 0 ? formatNumber(distanceKm) : ''}
          </span>
          <div
            class="w-full max-w-[42px] rounded-t-md bg-pink-500/80 hover:bg-pink-400 transition-all duration-300"
            style="height: ${height}%"
            title="${escapeHtml(`${monthLabel}: ${formatNumber(distanceKm, 1)} km · ${t('activities.count', { count: point.rideCount })}`)}"></div>
          <span class="text-[10px] uppercase tracking-wide text-slate-500">${escapeHtml(monthLabel)}</span>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
      <div class="flex items-end gap-2 h-40">${barsHtml}</div>
    </div>
  `;
}

/** @param {string} modalId */
export function openResponsiveModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.body.classList.add('overflow-hidden');
}

/** @param {string} modalId */
export function closeResponsiveModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  document.body.classList.remove('overflow-hidden');
}

export function bindGlobalModalEvents() {
  document.addEventListener('click', (event) => {
    const target = /** @type {HTMLElement | null} */ (event.target);
    if (!target) return;

    const closeBtn = target.closest('[data-close-modal]');
    if (closeBtn) {
      const modalId = closeBtn.getAttribute('data-close-modal');
      if (modalId) closeResponsiveModal(modalId);
      return;
    }

    if (target.matches('[data-modal-backdrop]') && target.id) {
      closeResponsiveModal(target.id);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    document.querySelectorAll('[data-modal-backdrop]:not(.hidden)').forEach((modal) => {
      if (modal.id) closeResponsiveModal(modal.id);
    });
  });
}
