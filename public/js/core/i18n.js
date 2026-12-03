// public/js/core/i18n.js

/**
 * @typedef {'id' | 'en'} SupportedLang
 * @typedef {keyof typeof DICT['id']} TranslationKey
 */

const STORAGE_KEY = 'geartrack_lang';
/** @type {SupportedLang} */
const DEFAULT_LANG = 'id';

export const DICT = {
  id: {
    'nav.dashboard': 'Dasbor',
    'nav.log': 'Catat',
    'nav.garage': 'Garasi',
    'nav.ledger': 'Biaya',
    'nav.activities': 'Riwayat',
    'common.save': 'Simpan',
    'common.cancel': 'Batal',
    'common.edit': 'Ubah',
    'common.delete': 'Hapus',
    'common.sync_strava': 'Sinkron Strava',
    'common.logout': 'Keluar',
    'common.loading': 'Memproses...',
    'common.empty': 'Belum ada data tercatat.',
    'common.select_bike': 'Pilih Sepeda',
    'common.category': 'Kategori',
    'common.date': 'Tanggal',
    'common.notes': 'Catatan (Opsional)',
    'common.hours_short': 'j',
    'common.minutes_short': 'mnt',
    'common.error_generic': 'Terjadi kesalahan. Silakan coba lagi.',
    'common.saved_success': 'Data berhasil disimpan.',
    'common.deleted_success': 'Data berhasil dihapus.',
    'common.confirm_delete': 'Hapus data ini secara permanen?',
    'common.dismiss': 'Tutup notifikasi',
    'common.skip_to_content': 'Lompat ke konten utama',
    'common.main_nav': 'Navigasi utama',

    'status.good': 'Prima',
    'status.warning': 'Perlu Cek',
    'status.critical': 'Kritis',
    'status.overdue': 'Wajib Ganti',

    'login.title': 'Masuk ke GearTrack',
    'login.subtitle': 'Kelola telemetri jarak tempuh dan keausan komponen sepeda.',
    'login.tab_signin': 'Masuk',
    'login.tab_signup': 'Daftar',
    'login.tab_reset': 'Reset Sandi',
    'login.email': 'Alamat Email',
    'login.password': 'Kata Sandi',
    'login.submit_signin': 'Masuk Sekarang',
    'login.submit_signup': 'Buat Akun',
    'login.submit_reset': 'Kirim Tautan Reset',
    'login.signup_success': 'Pendaftaran berhasil. Periksa email verifikasi Anda.',
    'login.reset_success': 'Tautan reset kata sandi telah dikirim ke email Anda.',

    'dashboard.title': 'Ringkasan Telemetri',
    'dashboard.subtitle': 'Pantau jarak tempuh, keausan komponen, dan aktivitas terbaru.',
    'dashboard.all_bikes': 'Semua Armada',
    'dashboard.quick_log': '+ Catat Aktivitas',
    'dashboard.kpi_distance': 'Total Jarak',
    'dashboard.kpi_rides': 'Total Aktivitas',
    'dashboard.kpi_attention': 'Perlu Perhatian',
    'dashboard.kpi_cost_km': 'Biaya / km',
    'dashboard.section_wear': 'Prioritas Perawatan Komponen',
    'dashboard.view_garage': 'Buka Garasi →',
    'dashboard.section_recent': 'Aktivitas Terbaru',
    'dashboard.view_ledger': 'Lihat Semua →',
    'dashboard.sync_success': 'Sinkronisasi Strava selesai ({count} aktivitas baru).',
    'dashboard.section_forecast': 'Perkiraan Servis Berikutnya',
    'dashboard.forecast_rate': '{km} km/hari ({days} hari)',
    'dashboard.view_activities': 'Lihat Semua →',

    'activities.title': 'Riwayat Aktivitas',
    'activities.subtitle':
      'Telusuri seluruh sesi bersepeda, tren jarak bulanan, dan statistik berkendara.',
    'activities.quick_log': '+ Catat Aktivitas',
    'activities.filter_period': 'Rentang Waktu',
    'activities.period_30': '30 Hari Terakhir',
    'activities.period_90': '90 Hari Terakhir',
    'activities.period_365': '1 Tahun Terakhir',
    'activities.period_all': 'Semua Waktu',
    'activities.filter_search': 'Cari judul atau catatan aktivitas...',
    'activities.kpi_rides': 'Jumlah Aktivitas',
    'activities.kpi_distance': 'Total Jarak',
    'activities.kpi_elevation': 'Total Elevasi',
    'activities.kpi_duration': 'Total Durasi',
    'activities.section_trend': 'Tren Jarak 6 Bulan',
    'activities.section_list': 'Daftar Aktivitas',
    'activities.count': '{count} aktivitas',
    'activities.col_date': 'Tanggal',
    'activities.col_title': 'Aktivitas',
    'activities.col_bike': 'Sepeda',
    'activities.col_distance': 'Jarak',
    'activities.col_duration': 'Durasi',
    'activities.col_elevation': 'Elevasi',
    'activities.avg_distance': 'Rata-rata {km} km / aktivitas',
    'activities.empty_title': 'Belum ada aktivitas',
    'activities.empty_body': 'Catat sesi bersepeda pertama Anda untuk melihat tren jarak dan statistik berkendara.',
    'activities.empty_trend_title': 'Belum ada tren',
    'activities.empty_trend_body': 'Grafik akan muncul setelah ada aktivitas pada rentang waktu yang dipilih.',

    'log.title': 'Catat Aktivitas & Servis',
    'log.subtitle': 'Tambahkan sesi bersepeda manual atau catatan perawatan baru.',
    'log.tab_ride': 'Aktivitas Bersepeda',
    'log.tab_maintenance': 'Perawatan & Suku Cadang',
    'log.ride_title': 'Nama Rute / Aktivitas',
    'log.ride_title_ph': 'Contoh: Morning Loop Puncak',
    'log.distance_km': 'Jarak Tempuh (km)',
    'log.duration_min': 'Durasi (Menit)',
    'log.elevation_m': 'Elevasi (m)',
    'log.submit_ride': 'Simpan Aktivitas',
    'log.maint_title': 'Nama Item / Servis',
    'log.maint_title_ph': 'Contoh: Ganti Rantai Shimano 105',
    'log.cost_idr': 'Biaya (IDR)',
    'log.odometer_at_service': 'Odometer Saat Servis (km)',
    'log.submit_maint': 'Simpan Catatan Biaya',

    'garage.title': 'Garasi & Komponen',
    'garage.subtitle': 'Pantau odometer armada dan batas keausan komponen.',
    'garage.add_bike': '+ Tambah Sepeda',
    'garage.add_component': '+ Pasang Komponen',
    'garage.fleet_heading': 'Armada Sepeda',
    'garage.components_heading': 'Status Keausan Komponen',
    'garage.odometer': 'Total Odometer',
    'garage.active': 'Aktif',
    'garage.archived': 'Arsip',
    'garage.used': 'Terpakai {km} km',
    'garage.remaining': 'Sisa {km} km',
    'garage.modal_bike_title': 'Data Sepeda',
    'garage.modal_comp_title': 'Data Komponen',
    'garage.field_bike_name': 'Nama Sepeda',
    'garage.field_brand': 'Merek & Model',
    'garage.field_odometer': 'Total Odometer (km)',
    'garage.field_archive': 'Arsipkan sepeda ini',
    'garage.field_comp_name': 'Nama Komponen',
    'garage.field_installed_km': 'Odometer Saat Pasang (km)',
    'garage.field_lifespan_km': 'Target Umur Pakai (km)',
    'garage.empty_bikes_title': 'Belum ada sepeda',
    'garage.empty_bikes_body': 'Tambahkan sepeda pertama Anda untuk mulai memantau odometer dan keausan komponen.',
    'garage.empty_components_title': 'Belum ada komponen',
    'garage.empty_components_body': 'Pasang komponen pada sepeda ini agar batas keausannya bisa dihitung otomatis.',

    'ledger.title': 'Buku Biaya & Riwayat',
    'ledger.subtitle': 'Catatan perawatan, suku cadang, dan rasio cost-per-km.',
    'ledger.add_entry': '+ Catat Biaya',
    'ledger.total_cost': 'Total Biaya Perawatan',
    'ledger.cost_per_km': 'Biaya per Kilometer',
    'ledger.entries': 'Total Transaksi',
    'ledger.avg_cost': 'Rata-rata / Transaksi',
    'ledger.filter_all_bikes': 'Semua Sepeda',
    'ledger.filter_all_categories': 'Semua Kategori',
    'ledger.filter_search': 'Cari keterangan transaksi...',
    'ledger.col_date': 'Tanggal',
    'ledger.col_item': 'Keterangan',
    'ledger.col_category': 'Kategori',
    'ledger.col_distance': 'Jarak',
    'ledger.col_cost': 'Biaya',
    'ledger.col_actions': 'Aksi',
    'ledger.modal_entry_title': 'Data Biaya Perawatan',
    'ledger.field_title': 'Keterangan Item / Servis',
    'ledger.field_cost': 'Biaya (IDR)',
    'ledger.field_distance': 'Odometer Saat Servis (Opsional)',
    'ledger.matrix_title': 'Status Komponen Berdasarkan Jarak Tempuh',
    'ledger.matrix_subtitle':
      'Kalkulasi otomatis dari odometer sepeda, riwayat penggantian terakhir, dan aturan component_rules.',
    'ledger.matrix_col_component': 'Komponen & Kategori',
    'ledger.matrix_col_bike': 'Sepeda',
    'ledger.matrix_col_usage': 'Jarak Terpakai / Batas',
    'ledger.matrix_col_remaining': 'Sisa Jarak',
    'ledger.matrix_col_status': 'Status',
    'ledger.matrix_loading': 'Memuat matriks jarak komponen...',
    'ledger.matrix_count': '{count} item komponen',
    'ledger.matrix_empty': 'Tidak ada aturan komponen yang sesuai dengan filter saat ini.',
    'ledger.matrix_error': 'Gagal memuat aturan komponen: {message}',
    'ledger.empty_title': 'Belum ada transaksi',
    'ledger.empty_body': 'Catat biaya servis atau suku cadang pertama Anda untuk melihat rasio cost-per-km.',

    'forecast.due_in': '≈ {days} hari lagi',
    'forecast.no_rate': 'Catat aktivitas untuk estimasi',
    'forecast.empty_title': 'Semua komponen aman',
    'forecast.empty_body': 'Belum ada komponen yang mendekati batas servis. Terus catat aktivitas agar estimasi tetap akurat.',
  },

  en: {
    'nav.dashboard': 'Dashboard',
    'nav.log': 'Log',
    'nav.garage': 'Garage',
    'nav.ledger': 'Ledger',
    'nav.activities': 'Rides',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.edit': 'Edit',
    'common.delete': 'Delete',
    'common.sync_strava': 'Sync Strava',
    'common.logout': 'Sign Out',
    'common.loading': 'Processing...',
    'common.empty': 'No records found.',
    'common.select_bike': 'Select Bike',
    'common.category': 'Category',
    'common.date': 'Date',
    'common.notes': 'Notes (Optional)',
    'common.hours_short': 'h',
    'common.minutes_short': 'min',
    'common.error_generic': 'Something went wrong. Please try again.',
    'common.saved_success': 'Saved successfully.',
    'common.deleted_success': 'Deleted successfully.',
    'common.confirm_delete': 'Delete this record permanently?',
    'common.dismiss': 'Dismiss notification',
    'common.skip_to_content': 'Skip to main content',
    'common.main_nav': 'Main navigation',

    'status.good': 'Good',
    'status.warning': 'Check Soon',
    'status.critical': 'Critical',
    'status.overdue': 'Overdue',

    'login.title': 'Sign in to GearTrack',
    'login.subtitle': 'Track cycling mileage and component wear thresholds.',
    'login.tab_signin': 'Sign In',
    'login.tab_signup': 'Sign Up',
    'login.tab_reset': 'Reset Password',
    'login.email': 'Email Address',
    'login.password': 'Password',
    'login.submit_signin': 'Sign In',
    'login.submit_signup': 'Create Account',
    'login.submit_reset': 'Send Reset Link',
    'login.signup_success': 'Account created. Please check your verification email.',
    'login.reset_success': 'Password reset link has been sent to your email.',

    'dashboard.title': 'Telemetry Overview',
    'dashboard.subtitle': 'Monitor mileage, component wear, and recent rides.',
    'dashboard.all_bikes': 'All Fleet',
    'dashboard.quick_log': '+ Log Activity',
    'dashboard.kpi_distance': 'Total Distance',
    'dashboard.kpi_rides': 'Total Rides',
    'dashboard.kpi_attention': 'Need Attention',
    'dashboard.kpi_cost_km': 'Cost / km',
    'dashboard.section_wear': 'Component Maintenance Priority',
    'dashboard.view_garage': 'Open Garage →',
    'dashboard.section_recent': 'Recent Activities',
    'dashboard.view_ledger': 'View All →',
    'dashboard.sync_success': 'Strava sync complete ({count} new activities).',
    'dashboard.section_forecast': 'Upcoming Service Forecast',
    'dashboard.forecast_rate': '{km} km/day ({days} days)',
    'dashboard.view_activities': 'View All →',

    'activities.title': 'Ride History',
    'activities.subtitle':
      'Browse every ride, monthly distance trends, and riding statistics.',
    'activities.quick_log': '+ Log Activity',
    'activities.filter_period': 'Time Range',
    'activities.period_30': 'Last 30 Days',
    'activities.period_90': 'Last 90 Days',
    'activities.period_365': 'Last 12 Months',
    'activities.period_all': 'All Time',
    'activities.filter_search': 'Search ride title or notes...',
    'activities.kpi_rides': 'Total Rides',
    'activities.kpi_distance': 'Total Distance',
    'activities.kpi_elevation': 'Total Elevation',
    'activities.kpi_duration': 'Total Duration',
    'activities.section_trend': '6-Month Distance Trend',
    'activities.section_list': 'Ride List',
    'activities.count': '{count} rides',
    'activities.col_date': 'Date',
    'activities.col_title': 'Ride',
    'activities.col_bike': 'Bike',
    'activities.col_distance': 'Distance',
    'activities.col_duration': 'Duration',
    'activities.col_elevation': 'Elevation',
    'activities.avg_distance': 'Avg {km} km / ride',
    'activities.empty_title': 'No rides yet',
    'activities.empty_body': 'Log your first ride to see distance trends and riding statistics.',
    'activities.empty_trend_title': 'No trend yet',
    'activities.empty_trend_body': 'The chart appears once there are rides in the selected time range.',

    'log.title': 'Log Activity & Maintenance',
    'log.subtitle': 'Record a manual ride or log a maintenance expense.',
    'log.tab_ride': 'Cycling Activity',
    'log.tab_maintenance': 'Maintenance & Parts',
    'log.ride_title': 'Route / Activity Title',
    'log.ride_title_ph': 'e.g. Morning Endurance Loop',
    'log.distance_km': 'Distance (km)',
    'log.duration_min': 'Duration (Minutes)',
    'log.elevation_m': 'Elevation Gain (m)',
    'log.submit_ride': 'Save Activity',
    'log.maint_title': 'Item / Service Description',
    'log.maint_title_ph': 'e.g. Replace Shimano 105 Chain',
    'log.cost_idr': 'Cost (IDR)',
    'log.odometer_at_service': 'Odometer at Service (km)',
    'log.submit_maint': 'Save Expense',

    'garage.title': 'Garage & Components',
    'garage.subtitle': 'Track fleet mileage and component wear thresholds.',
    'garage.add_bike': '+ Add Bike',
    'garage.add_component': '+ Add Component',
    'garage.fleet_heading': 'Bike Fleet',
    'garage.components_heading': 'Component Wear Status',
    'garage.odometer': 'Total Odometer',
    'garage.active': 'Active',
    'garage.archived': 'Archived',
    'garage.used': '{km} km used',
    'garage.remaining': '{km} km left',
    'garage.modal_bike_title': 'Bike Details',
    'garage.modal_comp_title': 'Component Details',
    'garage.field_bike_name': 'Bike Name',
    'garage.field_brand': 'Brand & Model',
    'garage.field_odometer': 'Total Odometer (km)',
    'garage.field_archive': 'Archive this bike',
    'garage.field_comp_name': 'Component Name',
    'garage.field_installed_km': 'Installed at Odometer (km)',
    'garage.field_lifespan_km': 'Target Lifespan (km)',
    'garage.empty_bikes_title': 'No bikes yet',
    'garage.empty_bikes_body': 'Add your first bike to start tracking odometer and component wear.',
    'garage.empty_components_title': 'No components yet',
    'garage.empty_components_body': 'Install a component on this bike so its wear limit can be calculated automatically.',

    'ledger.title': 'Cost & Service Ledger',
    'ledger.subtitle': 'Maintenance history, parts spending, and cost-per-km.',
    'ledger.add_entry': '+ Log Expense',
    'ledger.total_cost': 'Total Maintenance Cost',
    'ledger.cost_per_km': 'Cost per Kilometer',
    'ledger.entries': 'Total Entries',
    'ledger.avg_cost': 'Avg / Entry',
    'ledger.filter_all_bikes': 'All Bikes',
    'ledger.filter_all_categories': 'All Categories',
    'ledger.filter_search': 'Search entry description...',
    'ledger.col_date': 'Date',
    'ledger.col_item': 'Description',
    'ledger.col_category': 'Category',
    'ledger.col_distance': 'Distance',
    'ledger.col_cost': 'Cost',
    'ledger.col_actions': 'Actions',
    'ledger.modal_entry_title': 'Maintenance Expense',
    'ledger.field_title': 'Item / Service Description',
    'ledger.field_cost': 'Cost (IDR)',
    'ledger.field_distance': 'Odometer at Service (Optional)',
    'ledger.matrix_title': 'Component Status by Distance',
    'ledger.matrix_subtitle':
      'Calculated from bike odometer, last replacement history, and component_rules.',
    'ledger.matrix_col_component': 'Component & Category',
    'ledger.matrix_col_bike': 'Bike',
    'ledger.matrix_col_usage': 'Used / Limit',
    'ledger.matrix_col_remaining': 'Remaining',
    'ledger.matrix_col_status': 'Status',
    'ledger.matrix_loading': 'Loading component distance matrix...',
    'ledger.matrix_count': '{count} components',
    'ledger.matrix_empty': 'No component rules match the current filters.',
    'ledger.matrix_error': 'Failed to load component rules: {message}',
    'ledger.empty_title': 'No expenses yet',
    'ledger.empty_body': 'Log your first service or parts expense to see the cost-per-km ratio.',

    'forecast.due_in': 'in ~{days} days',
    'forecast.no_rate': 'Log rides to estimate',
    'forecast.empty_title': 'All components healthy',
    'forecast.empty_body': 'No component is close to its service limit. Keep logging rides so the estimate stays accurate.',
  },
};

/** @returns {SupportedLang} */
export function getLang() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === 'en' || saved === 'id' ? saved : DEFAULT_LANG;
}

/** @param {SupportedLang} lang */
export function setLang(lang) {
  if (lang !== 'id' && lang !== 'en') return;
  localStorage.setItem(STORAGE_KEY, lang);
  document.documentElement.lang = lang;
  applyTranslations();
  window.dispatchEvent(new CustomEvent('geartrack:langchange', { detail: { lang } }));
}

/**
 * @param {TranslationKey | (string & {})} key
 * @param {Record<string, string | number>} [params]
 * @returns {string}
 */
export function t(key, params = {}) {
  const lang = getLang();
  const activeDict = /** @type {Record<string, string>} */ (DICT[lang]);
  const fallbackDict = /** @type {Record<string, string>} */ (DICT[DEFAULT_LANG]);

  let text = activeDict?.[key] ?? fallbackDict?.[key] ?? String(key);
  for (const [k, v] of Object.entries(params)) {
    text = text.replaceAll(`{${k}}`, String(v));
  }
  return text;
}

/** @param {ParentNode} [root] */
export function applyTranslations(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });

  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', t(key));
  });
}

/**
 * @param {number | null | undefined} value
 * @param {number} [decimals]
 * @returns {string}
 */
export function formatNumber(value, decimals = 0) {
  const locale = getLang() === 'id' ? 'id-ID' : 'en-US';
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value ?? 0);
}

/**
 * @param {number | null | undefined} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  const locale = getLang() === 'id' ? 'id-ID' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount ?? 0);
}

/**
 * Memformat durasi menit menjadi teks jam/menit sesuai bahasa aktif.
 * @param {number | null | undefined} totalMinutes
 * @returns {string}
 */
export function formatDuration(totalMinutes) {
  const minutes = Math.max(0, Math.round(Number(totalMinutes) || 0));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours <= 0) return `${formatNumber(rest)} ${t('common.minutes_short')}`;
  return `${formatNumber(hours)}${t('common.hours_short')} ${formatNumber(rest)} ${t('common.minutes_short')}`;
}
