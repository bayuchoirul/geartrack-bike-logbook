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

/**
 * @typedef {Object} EmptyStateOptions
 * @property {string} [messageKey]
 * @property {string} [titleKey]
 * @property {string} [icon]
 * @property {{ href: string, labelKey: string } | null} [action]
 */

/**
 * @param {EmptyStateOptions} [options]
 * @returns {string}
 */
function buildEmptyState(options = {}) {
  const {
    messageKey = 'common.empty',
    titleKey = '',
    icon = '📭',
    action = null,
  } = options;

  return `
    <div class="empty-state">
      <span class="empty-state-icon" aria-hidden="true">${escapeHtml(icon)}</span>
      ${
        titleKey
          ? `<p class="text-sm font-semibold text-slate-200">${escapeHtml(t(titleKey))}</p>`
          : ''
      }
      <p class="max-w-sm text-xs text-slate-400">${escapeHtml(t(messageKey))}</p>
      ${
        action
          ? `<a href="${escapeHtml(action.href)}" class="btn-secondary mt-2">${escapeHtml(t(action.labelKey))}</a>`
          : ''
      }
    </div>
  `;
}

/**
 * Menampilkan placeholder shimmer saat data masih dimuat.
 * @param {string} containerId
 * @param {{ rows?: number, variant?: 'list' | 'cards' | 'stats' | 'table' }} [options]
 */
export function renderSkeleton(containerId, options = {}) {
  const { rows = 3, variant = 'list' } = options;
  const container = document.getElementById(containerId);
  if (!container) return;

  const count = Math.max(1, Math.min(8, Math.round(rows)));

  if (variant === 'stats') {
    container.innerHTML = `
      <div class="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4" aria-hidden="true">
        ${Array.from({ length: 4 })
          .map(
            () => `
          <div class="stat-card space-y-2">
            <div class="skeleton h-3 w-20"></div>
            <div class="skeleton h-6 w-24"></div>
          </div>`
          )
          .join('')}
      </div>
    `;
    return;
  }

  if (variant === 'cards') {
    container.innerHTML = `
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
        ${Array.from({ length: count })
          .map(
            () => `
          <div class="card space-y-3 p-4">
            <div class="skeleton h-3 w-24"></div>
            <div class="skeleton h-4 w-40"></div>
            <div class="skeleton h-2 w-full"></div>
            <div class="skeleton h-3 w-32"></div>
          </div>`
          )
          .join('')}
      </div>
    `;
    return;
  }

  if (variant === 'table') {
    container.innerHTML = `
      <div class="card overflow-hidden" aria-hidden="true">
        ${Array.from({ length: count })
          .map(
            () => `
          <div class="flex items-center gap-4 border-b border-slate-800/70 px-4 py-3.5 last:border-0">
            <div class="skeleton h-3 w-16"></div>
            <div class="skeleton h-3 flex-1"></div>
            <div class="skeleton h-3 w-20"></div>
          </div>`
          )
          .join('')}
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="space-y-3" aria-hidden="true">
      ${Array.from({ length: count })
        .map(
          () => `
        <div class="card space-y-2.5 p-4">
          <div class="skeleton h-3 w-28"></div>
          <div class="skeleton h-4 w-3/5"></div>
          <div class="skeleton h-2 w-full"></div>
        </div>`
        )
        .join('')}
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
  button.setAttribute('aria-busy', isLoading ? 'true' : 'false');

  if (isLoading) {
    button.innerHTML = `
      <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true"></span>
      <span>${escapeHtml(t('common.loading'))}</span>
    `;
  } else {
    button.textContent = t(defaultLabelKey);
  }
}

/**
 * @param {string} message
 * @param {'success' | 'error' | 'info'} [type]
 */
export function showToast(message, type = 'info') {
  const existing = document.getElementById('geartrack-toast');
  if (existing) existing.remove();

  const palette = {
    success: 'border-emerald-500/40 bg-slate-900/95 text-emerald-200',
    error: 'border-rose-500/40 bg-slate-900/95 text-rose-200',
    info: 'border-pink-500/40 bg-slate-900/95 text-slate-100',
  };

  const icons = { success: '✓', error: '!', info: 'i' };

  const toast = document.createElement('div');
  toast.id = 'geartrack-toast';
  toast.className = ['toast', palette[type] ?? palette.info].join(' ');
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
  toast.innerHTML = `
    <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-bold" aria-hidden="true">
      ${escapeHtml(icons[type] ?? icons.info)}
    </span>
    <span class="flex-1 leading-snug">${escapeHtml(message)}</span>
    <button type="button" data-toast-close class="shrink-0 rounded-md px-1.5 text-base leading-none opacity-60 transition hover:opacity-100" aria-label="${escapeHtml(t('common.dismiss'))}">×</button>
  `;

  document.body.appendChild(toast);

  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const dismiss = () => {
    if (timer) clearTimeout(timer);
    toast.classList.add('toast-leaving');
    setTimeout(() => toast.remove(), 200);
  };

  toast.querySelector('[data-toast-close]')?.addEventListener('click', dismiss);
  timer = setTimeout(dismiss, 4000);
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
    container.innerHTML = buildEmptyState({
      icon: '🚲',
      titleKey: 'garage.empty_bikes_title',
      messageKey: 'garage.empty_bikes_body',
      action: { href: '/garage', labelKey: 'garage.add_bike' },
    });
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
          role="button"
          tabindex="0"
          aria-pressed="${isSelected ? 'true' : 'false'}"
          aria-label="${escapeHtml(bike.name)}"
          class="card-interactive flex cursor-pointer flex-col justify-between gap-4 p-4 ${borderClass}">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h3 class="truncate text-base font-semibold text-white">${escapeHtml(bike.name)}</h3>
              <p class="mt-0.5 truncate text-xs text-slate-400">${escapeHtml(bike.brandModel || '—')}</p>
            </div>
            <span class="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              bike.isArchived
                ? 'bg-slate-800 text-slate-400'
                : 'bg-emerald-500/10 text-emerald-300 ring-1 ring-inset ring-emerald-500/30'
            }">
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

            <button
              type="button"
              data-action="edit-bike"
              data-id="${escapeHtml(bike.id)}"
              class="inline-flex min-h-9 items-center rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800">
              ${escapeHtml(t('common.edit'))}
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  container.innerHTML = `<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">${cardsHtml}</div>`;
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
    container.innerHTML = buildEmptyState({
      icon: '🧰',
      titleKey: 'garage.empty_components_title',
      messageKey: 'garage.empty_components_body',
      action: actions ? { href: '/garage', labelKey: 'garage.add_component' } : null,
    });
    return;
  }

  const cardsHtml = visible
    .map((item) => {
      const status = item.status || getWearStatus(item.wearPercentage);
      const style = STATUS_STYLES[status] ?? STATUS_STYLES.good;
      const barWidth = Math.min(100, Math.max(0, Number(item.wearPercentage) || 0));

      return `
        <article class="card flex flex-col gap-3 p-4 transition duration-200 hover:border-slate-700">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <span class="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                <span class="h-1.5 w-1.5 shrink-0 rounded-full ${style.barClass}" aria-hidden="true"></span>
                <span class="truncate">${escapeHtml(item.category)}</span>
                ${showBikeName && item.bikeName ? `<span class="truncate">· ${escapeHtml(item.bikeName)}</span>` : ''}
              </span>
              <h4 class="mt-0.5 truncate text-sm font-semibold text-white">${escapeHtml(item.name)}</h4>
            </div>
            <span class="shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badgeClass}">
              ${escapeHtml(t(style.i18nKey))} · ${formatNumber(item.wearPercentage, 0)}%
            </span>
          </div>

          <div
            class="relative h-2 w-full overflow-hidden rounded-full bg-slate-800"
            role="progressbar"
            aria-valuenow="${Math.round(barWidth)}"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label="${escapeHtml(item.name)}">
            <div class="h-full rounded-full transition-all duration-500 ${style.barClass}" style="width: ${barWidth}%"></div>
          </div>

          <div class="flex items-center justify-between text-xs tabular-nums text-slate-400">
            <span>${escapeHtml(t('garage.used', { km: formatNumber(item.distanceUsedKm, 0) }))}</span>
            <span class="font-medium ${item.needsAttention ? 'text-amber-300' : 'text-slate-200'}">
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
              class="inline-flex min-h-9 items-center rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800">
              ${escapeHtml(t('common.edit'))}
            </button>
            <button
              type="button"
              data-action="delete-component"
              data-id="${escapeHtml(item.id)}"
              class="inline-flex min-h-9 items-center rounded-lg border border-rose-500/30 px-3 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/10">
              ${escapeHtml(t('common.delete'))}
            </button>
          </div>`
              : ''
          }
        </article>
      `;
    })
    .join('');

  container.innerHTML = `<div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">${cardsHtml}</div>`;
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
 * @property {string} [icon]
 * @property {string} [hint]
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
    <div class="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
      ${metrics
        .map(
          (metric) => `
        <article class="stat-card">
          <div class="flex items-start justify-between gap-2">
            <span class="block text-xs text-slate-400">${escapeHtml(metric.label)}</span>
            ${
              metric.icon
                ? `<span class="text-sm leading-none opacity-70" aria-hidden="true">${escapeHtml(metric.icon)}</span>`
                : ''
            }
          </div>
          <strong class="mt-1.5 block truncate text-lg font-bold tabular-nums md:text-2xl ${metric.valueClass ?? 'text-white'}">
            ${escapeHtml(metric.value)}
          </strong>
          ${
            metric.hint
              ? `<span class="mt-1 block truncate text-[11px] text-slate-500">${escapeHtml(metric.hint)}</span>`
              : ''
          }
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
    container.innerHTML = buildEmptyState({
      icon: '🧾',
      titleKey: 'ledger.empty_title',
      messageKey: 'ledger.empty_body',
      action: { href: '/log-activity', labelKey: 'ledger.add_entry' },
    });
    return;
  }

  const mobileCardsHtml = entries
    .map(
      (entry) => `
      <article class="card space-y-3 p-4 transition duration-200 hover:border-slate-700">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>${formatDate(entry.date)}</span>
              <span class="chip">${escapeHtml(entry.category)}</span>
            </div>
            <h4 class="mt-1 truncate text-sm font-semibold text-white">${escapeHtml(entry.title)}</h4>
            <p class="mt-0.5 truncate text-xs text-slate-400">${escapeHtml(entry.bikeName || '')}</p>
          </div>
          <div class="shrink-0 text-right tabular-nums">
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
            class="inline-flex min-h-9 items-center rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800">
            ${escapeHtml(t('common.edit'))}
          </button>
          <button
            type="button"
            data-action="delete-entry"
            data-id="${escapeHtml(entry.id)}"
            class="inline-flex min-h-9 items-center rounded-lg border border-rose-500/30 px-3 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/10">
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
      <tr class="border-b border-slate-800/80 transition hover:bg-slate-800/40">
        <td class="whitespace-nowrap px-4 py-3.5 text-xs text-slate-300">${formatDate(entry.date)}</td>
        <td class="px-4 py-3.5">
          <div class="text-sm font-medium text-white">${escapeHtml(entry.title)}</div>
          <div class="text-xs text-slate-400">${escapeHtml(entry.bikeName || '')}</div>
        </td>
        <td class="whitespace-nowrap px-4 py-3.5">
          <span class="chip">${escapeHtml(entry.category)}</span>
        </td>
        <td class="whitespace-nowrap px-4 py-3.5 text-right text-sm tabular-nums text-slate-300">
          ${entry.distanceKm ? `${formatNumber(entry.distanceKm, 1)} km` : '—'}
        </td>
        <td class="whitespace-nowrap px-4 py-3.5 text-right text-sm font-semibold tabular-nums text-pink-400">
          ${formatCurrency(entry.cost)}
        </td>
        <td class="whitespace-nowrap px-4 py-3.5 text-right">
          <div class="inline-flex items-center gap-1.5">
            <button
              type="button"
              data-action="edit-entry"
              data-id="${escapeHtml(entry.id)}"
              class="inline-flex min-h-9 items-center rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800">
              ${escapeHtml(t('common.edit'))}
            </button>
            <button
              type="button"
              data-action="delete-entry"
              data-id="${escapeHtml(entry.id)}"
              class="inline-flex min-h-9 items-center rounded-lg border border-rose-500/30 px-3 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/10">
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

    <div class="hidden overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/80 md:block">
      <table class="w-full border-collapse text-left">
        <thead>
          <tr class="border-b border-slate-800 bg-slate-900 text-xs uppercase tracking-wider text-slate-400">
            <th class="px-4 py-3 font-semibold">${escapeHtml(t('ledger.col_date'))}</th>
            <th class="px-4 py-3 font-semibold">${escapeHtml(t('ledger.col_item'))}</th>
            <th class="px-4 py-3 font-semibold">${escapeHtml(t('ledger.col_category'))}</th>
            <th class="px-4 py-3 text-right font-semibold">${escapeHtml(t('ledger.col_distance'))}</th>
            <th class="px-4 py-3 text-right font-semibold">${escapeHtml(t('ledger.col_cost'))}</th>
            <th class="px-4 py-3 text-right font-semibold">${escapeHtml(t('ledger.col_actions'))}</th>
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
    container.innerHTML = buildEmptyState({
      icon: '🗓️',
      titleKey: 'forecast.empty_title',
      messageKey: 'forecast.empty_body',
    });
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
        <article class="card relative overflow-hidden p-4 transition duration-200 hover:border-slate-700">
          <span class="absolute inset-y-0 left-0 w-1 ${style.barClass}" aria-hidden="true"></span>
          <div class="space-y-2.5 pl-2">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <span class="block truncate text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  ${escapeHtml(item.category)}${item.bikeName ? ` · ${escapeHtml(item.bikeName)}` : ''}
                </span>
                <h4 class="truncate text-sm font-semibold text-white">${escapeHtml(item.name)}</h4>
              </div>
              <span class="shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badgeClass}">
                ${escapeHtml(t(style.i18nKey))} · ${formatNumber(item.wearPercentage, 0)}%
              </span>
            </div>

            <div class="flex items-center justify-between gap-2 text-xs tabular-nums text-slate-400">
              <span>${escapeHtml(t('garage.remaining', { km: formatNumber(item.kmToService, 0) }))}</span>
              <span class="truncate font-medium text-slate-200">${escapeHtml(etaText)}</span>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  container.innerHTML = `<div class="grid grid-cols-1 gap-3 md:grid-cols-2">${cardsHtml}</div>`;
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
    container.innerHTML = buildEmptyState({
      icon: '🚴',
      titleKey: 'activities.empty_title',
      messageKey: 'activities.empty_body',
      action: { href: '/log-activity', labelKey: 'activities.quick_log' },
    });
    return;
  }

  /** @param {ActivityLog} activity @returns {string} */
  const bikeNameOf = (activity) =>
    activity.bikeName || bikeNames.get(activity.bikeId) || '';

  const mobileCardsHtml = list
    .map(
      (activity) => `
      <article class="card space-y-2.5 p-4 transition duration-200 hover:border-slate-700">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>${formatDate(activity.date)}</span>
              ${
                bikeNameOf(activity)
                  ? `<span class="chip">${escapeHtml(bikeNameOf(activity))}</span>`
                  : ''
              }
            </div>
            <h4 class="mt-1 truncate text-sm font-semibold text-white">${escapeHtml(activity.title)}</h4>
          </div>
          <span class="shrink-0 text-sm font-bold tabular-nums text-pink-400">
            ${formatNumber(activity.distanceKm, 1)} km
          </span>
        </div>

        <div class="flex items-center gap-4 text-xs tabular-nums text-slate-400">
          <span>⏱ ${escapeHtml(formatDuration(activity.durationMinutes))}</span>
          <span>↑ ${formatNumber(activity.elevationGainM)} m</span>
        </div>
      </article>
    `
    )
    .join('');

  const desktopRowsHtml = list
    .map(
      (activity) => `
      <tr class="border-b border-slate-800/80 transition hover:bg-slate-800/40">
        <td class="whitespace-nowrap px-4 py-3.5 text-xs text-slate-300">${formatDate(activity.date)}</td>
        <td class="px-4 py-3.5">
          <div class="text-sm font-medium text-white">${escapeHtml(activity.title)}</div>
          <div class="text-xs text-slate-400">${escapeHtml(bikeNameOf(activity))}</div>
        </td>
        <td class="whitespace-nowrap px-4 py-3.5 text-right text-sm font-semibold tabular-nums text-pink-400">
          ${formatNumber(activity.distanceKm, 1)} km
        </td>
        <td class="whitespace-nowrap px-4 py-3.5 text-right text-sm tabular-nums text-slate-300">
          ${escapeHtml(formatDuration(activity.durationMinutes))}
        </td>
        <td class="whitespace-nowrap px-4 py-3.5 text-right text-sm tabular-nums text-slate-300">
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

    <div class="hidden overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/80 md:block">
      <table class="w-full border-collapse text-left">
        <thead>
          <tr class="border-b border-slate-800 bg-slate-900 text-xs uppercase tracking-wider text-slate-400">
            <th class="px-4 py-3 font-semibold">${escapeHtml(t('activities.col_date'))}</th>
            <th class="px-4 py-3 font-semibold">${escapeHtml(t('activities.col_title'))}</th>
            <th class="px-4 py-3 text-right font-semibold">${escapeHtml(t('activities.col_distance'))}</th>
            <th class="px-4 py-3 text-right font-semibold">${escapeHtml(t('activities.col_duration'))}</th>
            <th class="px-4 py-3 text-right font-semibold">${escapeHtml(t('activities.col_elevation'))}</th>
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
    container.innerHTML = buildEmptyState({
      icon: '📈',
      titleKey: 'activities.empty_trend_title',
      messageKey: 'activities.empty_trend_body',
    });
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
        <div class="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
          <span class="text-[10px] font-medium tabular-nums text-slate-300">
            ${distanceKm > 0 ? formatNumber(distanceKm) : ''}
          </span>
          <div
            class="w-full max-w-[42px] rounded-t-md bg-gradient-to-t from-pink-600 to-pink-400 transition-all duration-500 hover:from-pink-500 hover:to-pink-300"
            style="height: ${height}%"
            title="${escapeHtml(`${monthLabel}: ${formatNumber(distanceKm, 1)} km · ${t('activities.count', { count: point.rideCount })}`)}"></div>
          <span class="text-[10px] uppercase tracking-wide text-slate-500">${escapeHtml(monthLabel)}</span>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="card p-4">
      <div class="flex h-40 items-end gap-2 border-b border-slate-800/80 pb-1">${barsHtml}</div>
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
