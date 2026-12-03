// public/js/controllers/ledger-controller.js
import { createPageController } from './app-controller.js';
import { formatNumber, t } from '../core/i18n.js';
import { STATUS_STYLES } from '../core/constants.js';
import { buildComponentRuleMatrix } from '../domain/component-rules.js';
import { filterLedgerEntries, summarizeMaintenanceLedger } from '../domain/maintenance-ledger.js';
import {
  closeResponsiveModal,
  escapeHtml,
  openResponsiveModal,
  populateCategoryOptions,
  renderLedgerRecords,
  renderLedgerSummaryCards,
  setButtonLoading,
  showToast,
} from '../ui/ui-bindings.js';
import {
  deleteLedgerEntry,
  fetchComponentRules,
  fetchUserBikes,
  fetchUserComponents,
  fetchUserLedger,
  upsertLedgerEntry,
} from '../services/telemetry-service.js';

/**
 * @typedef {import('../types/models.js').Bike} Bike
 * @typedef {import('../types/models.js').GearComponent} GearComponent
 * @typedef {import('../types/models.js').LedgerEntry} LedgerEntry
 * @typedef {import('../services/telemetry-service.js').ComponentRule} ComponentRule
 * @typedef {import('./app-controller.js').UserSession} UserSession
 */

const MODAL_ID = 'modal-ledger-entry';

/**
 * @type {{
 *   bikes: Bike[],
 *   entries: LedgerEntry[],
 *   components: GearComponent[],
 *   rules: ComponentRule[],
 *   rulesError: string,
 *   selectedBikeId: string,
 *   selectedCategory: string,
 *   searchQuery: string
 * }}
 */
const state = {
  bikes: [],
  entries: [],
  components: [],
  rules: [],
  rulesError: '',
  selectedBikeId: '',
  selectedCategory: '',
  searchQuery: '',
};

/** @returns {LedgerEntry[]} */
function getFilteredEntries() {
  return filterLedgerEntries(state.entries, {
    bikeId: state.selectedBikeId,
    category: state.selectedCategory,
    query: state.searchQuery,
  });
}

/** @param {number} value @returns {string} */
function formatKm(value) {
  return formatNumber(value, Number.isInteger(value) ? 0 : 1);
}

/** @returns {Bike[]} */
function getActiveBikes() {
  return state.bikes.filter((bike) => !bike.isArchived);
}

function renderComponentDistanceMatrix() {
  const tbody = document.getElementById('component-rules-tbody');
  const countBadge = document.getElementById('component-rules-count');
  if (!tbody) return;

  if (state.rulesError) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="px-4 py-6 text-center text-xs text-rose-400">
          ${escapeHtml(t('ledger.matrix_error', { message: state.rulesError }))}
        </td>
      </tr>
    `;
    return;
  }

  const rows = buildComponentRuleMatrix({
    bikes: state.bikes,
    components: state.components,
    entries: state.entries,
    rules: state.rules,
    bikeId: state.selectedBikeId,
    category: state.selectedCategory,
    query: state.searchQuery,
  });

  if (countBadge) {
    countBadge.textContent = t('ledger.matrix_count', { count: rows.length });
  }

  if (rows.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="px-4 py-6 text-center text-xs text-slate-500">
          ${escapeHtml(t('ledger.matrix_empty'))}
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = rows
    .map(({ rule, bike, usedKm, lifespanKm, remainingKm, wearPercentage, status }) => {
      const style = STATUS_STYLES[status] ?? STATUS_STYLES.good;
      const barWidth = Math.min(100, Math.max(0, wearPercentage));

      return `
        <tr class="hover:bg-slate-900/60 transition">
          <td class="px-4 py-3">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-medium text-white">${escapeHtml(rule.categoryName)}</span>
              <span class="rounded-md border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                ${escapeHtml(rule.badgeLabel)}
              </span>
            </div>
            ${
              rule.description
                ? `<p class="mt-0.5 text-[11px] text-slate-400 line-clamp-1">${escapeHtml(rule.description)}</p>`
                : ''
            }
          </td>
          <td class="px-4 py-3 text-slate-300 font-medium whitespace-nowrap">
            ${escapeHtml(bike.name)}
          </td>
          <td class="px-4 py-3 whitespace-nowrap">
            <div class="text-xs text-slate-200 font-medium">
              ${formatKm(usedKm)} / ${formatKm(lifespanKm)} km
            </div>
            <div class="mt-1.5 h-1.5 w-28 sm:w-36 overflow-hidden rounded-full bg-slate-800">
              <div class="h-full ${style.barClass}" style="width: ${barWidth}%"></div>
            </div>
          </td>
          <td class="px-4 py-3 text-xs font-medium text-slate-300 whitespace-nowrap">
            ${formatKm(remainingKm)} km
          </td>
          <td class="px-4 py-3 text-right whitespace-nowrap">
            <span class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badgeClass}">
              ${escapeHtml(t(style.i18nKey))} · ${formatNumber(wearPercentage, 0)}%
            </span>
          </td>
        </tr>
      `;
    })
    .join('');
}

/** @param {LedgerEntry[]} filteredEntries */
function renderSummaryCards(filteredEntries) {
  const totalKm = getActiveBikes()
    .filter((bike) => !state.selectedBikeId || bike.id === state.selectedBikeId)
    .reduce((sum, bike) => sum + (Number(bike.totalOdometerKm) || 0), 0);

  renderLedgerSummaryCards(
    summarizeMaintenanceLedger(filteredEntries, totalKm),
    'ledger-summary-cards'
  );
}

/** @param {LedgerEntry[]} filteredEntries */
function renderRecords(filteredEntries) {
  const bikeNames = new Map(state.bikes.map((bike) => [bike.id, bike.name]));
  renderLedgerRecords(
    filteredEntries.map((entry) => ({
      ...entry,
      bikeName: bikeNames.get(entry.bikeId) ?? '',
    })),
    'ledger-records'
  );
}

function render() {
  const filterBike = /** @type {HTMLSelectElement | null} */ (
    document.getElementById('filter-ledger-bike')
  );
  const entryBike = /** @type {HTMLSelectElement | null} */ (
    document.getElementById('entry-bike')
  );
  const activeBikes = getActiveBikes();

  if (filterBike) {
    filterBike.innerHTML = [
      `<option value="">${escapeHtml(t('ledger.filter_all_bikes'))}</option>`,
      ...activeBikes.map(
        (bike) =>
          `<option value="${escapeHtml(bike.id)}" ${bike.id === state.selectedBikeId ? 'selected' : ''}>${escapeHtml(bike.name)}</option>`
      ),
    ].join('');
  }

  if (entryBike) {
    entryBike.innerHTML = activeBikes
      .map((bike) => `<option value="${escapeHtml(bike.id)}">${escapeHtml(bike.name)}</option>`)
      .join('');
  }

  const filteredEntries = getFilteredEntries();
  renderSummaryCards(filteredEntries);
  renderComponentDistanceMatrix();
  renderRecords(filteredEntries);
}

/** @param {LedgerEntry} entry */
function fillEntryForm(entry) {
  const form = /** @type {HTMLFormElement | null} */ (
    document.getElementById('form-ledger-entry')
  );
  if (!form) return;

  /** @param {string} name @param {string} value */
  const setValue = (name, value) => {
    const field = /** @type {HTMLInputElement | HTMLSelectElement | null} */ (
      form.elements.namedItem(name)
    );
    if (field) field.value = value;
  };

  setValue('id', entry.id);
  setValue('bikeId', entry.bikeId);
  setValue('date', entry.date);
  setValue('title', entry.title);
  setValue('category', entry.category);
  setValue('cost', String(entry.cost));
  setValue('distanceKm', entry.distanceKm !== null ? String(entry.distanceKm) : '');
}

/** @param {{ session: UserSession }} ctx */
function bindEvents({ session }) {
  const today = new Date().toISOString().slice(0, 10);

  populateCategoryOptions('filter-ledger-category', 'ledger.filter_all_categories');
  populateCategoryOptions('entry-category');

  document.getElementById('filter-ledger-bike')?.addEventListener('change', (e) => {
    state.selectedBikeId = /** @type {HTMLSelectElement} */ (e.currentTarget).value;
    render();
  });

  document.getElementById('filter-ledger-category')?.addEventListener('change', (e) => {
    state.selectedCategory = /** @type {HTMLSelectElement} */ (e.currentTarget).value;
    render();
  });

  document.getElementById('filter-ledger-search')?.addEventListener('input', (e) => {
    state.searchQuery = /** @type {HTMLInputElement} */ (e.currentTarget).value;
    render();
  });

  document.getElementById('btn-open-ledger-modal')?.addEventListener('click', () => {
    const form = /** @type {HTMLFormElement | null} */ (
      document.getElementById('form-ledger-entry')
    );
    if (form) {
      form.reset();
      const idInput = /** @type {HTMLInputElement | null} */ (form.elements.namedItem('id'));
      const dateInput = /** @type {HTMLInputElement | null} */ (form.elements.namedItem('date'));
      if (idInput) idInput.value = '';
      if (dateInput) dateInput.value = today;
    }
    openResponsiveModal(MODAL_ID);
  });

  document.getElementById('ledger-records')?.addEventListener('click', async (e) => {
    const target = /** @type {HTMLElement} */ (e.target);
    const editId = target.closest('[data-action="edit-entry"]')?.getAttribute('data-id');

    if (editId) {
      const entry = state.entries.find((item) => item.id === editId);
      if (entry) {
        fillEntryForm(entry);
        openResponsiveModal(MODAL_ID);
      }
      return;
    }

    const deleteId = target.closest('[data-action="delete-entry"]')?.getAttribute('data-id');
    if (!deleteId || !window.confirm(t('common.confirm_delete'))) return;

    try {
      await deleteLedgerEntry(deleteId);
      state.entries = state.entries.filter((item) => item.id !== deleteId);
      showToast(t('common.deleted_success'), 'success');
      render();
    } catch (err) {
      console.error('[LedgerController] Delete error:', err);
      showToast(t('common.error_generic'), 'error');
    }
  });

  document.getElementById('form-ledger-entry')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = /** @type {HTMLFormElement} */ (e.currentTarget);
    const btn = document.getElementById('btn-save-ledger');
    const fd = new FormData(form);
    const rawId = String(fd.get('id') || '').trim();
    const rawDistance = fd.get('distanceKm');

    setButtonLoading(btn, true, 'common.save');
    try {
      await upsertLedgerEntry(session.user.id, {
        id: rawId || undefined,
        bikeId: String(fd.get('bikeId') || ''),
        date: String(fd.get('date') || today),
        title: String(fd.get('title') || '').trim(),
        category: String(fd.get('category') || 'Service'),
        cost: Number(fd.get('cost') || 0),
        distanceKm: rawDistance !== null && rawDistance !== '' ? Number(rawDistance) : null,
      });
      closeResponsiveModal(MODAL_ID);
      showToast(t('common.saved_success'), 'success');
      await loadData({ session });
      render();
    } catch (err) {
      console.error('[LedgerController] Save error:', err);
      showToast(t('common.error_generic'), 'error');
    } finally {
      setButtonLoading(btn, false, 'common.save');
    }
  });
}

/** @param {{ session: UserSession }} ctx */
async function loadData({ session }) {
  const [bikesRes, entriesRes, componentsRes, rulesRes] = await Promise.allSettled([
    fetchUserBikes(session.user.id),
    fetchUserLedger(session.user.id),
    fetchUserComponents(session.user.id),
    fetchComponentRules(),
  ]);

  state.bikes = bikesRes.status === 'fulfilled' ? bikesRes.value : [];
  state.entries = entriesRes.status === 'fulfilled' ? entriesRes.value : [];
  state.components = componentsRes.status === 'fulfilled' ? componentsRes.value : [];

  if (rulesRes.status === 'fulfilled') {
    state.rules = rulesRes.value;
    state.rulesError = '';
  } else {
    state.rules = [];
    state.rulesError =
      rulesRes.reason instanceof Error ? rulesRes.reason.message : String(rulesRes.reason);
  }
}

createPageController({ bindEvents, loadData, onRender: render });
