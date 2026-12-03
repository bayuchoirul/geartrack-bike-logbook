// public/js/ui/app-shell.js
import { applyTranslations, getLang, setLang, t } from '../core/i18n.js';

/**
 * @typedef {import('../core/i18n.js').SupportedLang} SupportedLang
 * @typedef {import('../core/i18n.js').TranslationKey} TranslationKey
 * @typedef {{ href: string, key: TranslationKey, icon: string }} NavItem
 * @typedef {{ showNav?: boolean, onLogout?: () => Promise<void> | void }} AppShellOptions
 */

/** @type {NavItem[]} */
const NAV_ITEMS = [
  { href: '/', key: 'nav.dashboard', icon: '📊' },
  { href: '/activities', key: 'nav.activities', icon: '🗺️' },
  { href: '/log-activity', key: 'nav.log', icon: '➕' },
  { href: '/garage', key: 'nav.garage', icon: '🚲' },
  { href: '/ledger', key: 'nav.ledger', icon: '🧾' },
];

/** @param {string} href @returns {boolean} */
function isCurrentRoute(href) {
  const path = window.location.pathname.replace(/\.html$/, '') || '/';
  return path === href;
}

/** @param {unknown} raw @returns {string} */
function escapeShell(raw) {
  return String(raw ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** @param {AppShellOptions} [options] */
export function initAppShell(options = {}) {
  const { showNav = true, onLogout } = options;
  const mount = document.getElementById('app-shell');
  if (!mount) return;

  /** @type {SupportedLang} */
  const currentLang = getLang();

  const desktopLinks = showNav
    ? NAV_ITEMS.map((item) => {
        const active = isCurrentRoute(item.href);
        const cls = active ? 'nav-link nav-link-active' : 'nav-link nav-link-idle';
        return `
          <a href="${item.href}" class="${cls}"${active ? ' aria-current="page"' : ''}>
            <span data-i18n="${item.key}">${t(item.key)}</span>
          </a>`;
      }).join('')
    : '';

  const mobileLinks = showNav
    ? NAV_ITEMS.map((item) => {
        const active = isCurrentRoute(item.href);
        const cls = active
          ? 'mobile-nav-link mobile-nav-link-active text-pink-400'
          : 'mobile-nav-link text-slate-400 hover:text-slate-200';
        return `
          <a href="${item.href}" class="${cls}"${active ? ' aria-current="page"' : ''}>
            <span class="text-base leading-none" aria-hidden="true">${item.icon}</span>
            <span data-i18n="${item.key}">${t(item.key)}</span>
          </a>`;
      }).join('')
    : '';

  const logoutBtn = showNav
    ? `<button type="button" id="shell-btn-logout" data-i18n="common.logout"
        class="inline-flex min-h-9 items-center rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white">
        ${t('common.logout')}
      </button>`
    : '';

  mount.innerHTML = `
    <a href="#main-content" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-pink-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white">
      ${escapeShell(t('common.skip_to_content'))}
    </a>

    <header class="sticky top-0 z-40 border-b border-slate-800 bg-slate-900/95 pt-safe backdrop-blur">
      <div class="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
        <a href="${showNav ? '/' : '/login'}" class="flex items-center gap-2 font-bold tracking-tight text-white">
          <span class="h-2.5 w-2.5 rounded-full bg-pink-500" aria-hidden="true"></span>
          <span>GearTrack</span>
        </a>

        ${showNav ? `<nav class="hidden items-center gap-1 md:flex" aria-label="${escapeShell(t('common.main_nav'))}">${desktopLinks}</nav>` : ''}

        <div class="flex items-center gap-2">
          <div class="inline-flex rounded-lg border border-slate-700 bg-slate-800 p-0.5" role="group" aria-label="Language">
            <button type="button" data-set-lang="id" aria-pressed="${currentLang === 'id' ? 'true' : 'false'}"
              class="min-h-7 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                currentLang === 'id' ? 'bg-pink-600 text-white' : 'text-slate-400 hover:text-white'
              }">ID</button>
            <button type="button" data-set-lang="en" aria-pressed="${currentLang === 'en' ? 'true' : 'false'}"
              class="min-h-7 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                currentLang === 'en' ? 'bg-pink-600 text-white' : 'text-slate-400 hover:text-white'
              }">EN</button>
          </div>
          ${logoutBtn}
        </div>
      </div>
    </header>

    ${
      showNav
        ? `<nav class="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-800 bg-slate-900/95 pb-safe backdrop-blur md:hidden" aria-label="${escapeShell(t('common.main_nav'))}">
            ${mobileLinks}
          </nav>`
        : ''
    }
  `;

  mount.querySelectorAll('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetLang = btn.getAttribute('data-set-lang');
      if (targetLang === 'id' || targetLang === 'en') {
        setLang(targetLang);
        initAppShell(options);
      }
    });
  });

  if (onLogout) {
    mount.querySelector('#shell-btn-logout')?.addEventListener('click', () => {
      void onLogout();
    });
  }

  document.documentElement.lang = currentLang;
  applyTranslations();
}
