import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMonthlyDistanceSeries,
  filterActivities,
  summarizeActivities,
} from '../public/js/domain/activity-history.js';

const NOW = '2026-12-03T12:00:00.000Z';

const ACTIVITIES = [
  {
    id: 'a1',
    bikeId: 'b1',
    title: 'Morning Loop',
    date: '2026-12-01',
    distanceKm: 40,
    durationMinutes: 90,
    elevationGainM: 500,
    notes: 'Z2 endurance',
  },
  {
    id: 'a2',
    bikeId: 'b2',
    title: 'Gravel Puncak',
    date: '2026-11-20',
    distanceKm: 60,
    durationMinutes: 180,
    elevationGainM: 1200,
    notes: '',
  },
  {
    id: 'a3',
    bikeId: 'b1',
    title: 'Recovery Spin',
    date: '2026-06-01',
    distanceKm: 20,
    durationMinutes: 45,
    elevationGainM: 100,
    notes: 'easy',
  },
];

test('filterActivities menyaring berdasarkan sepeda, periode, dan kata kunci', () => {
  const byBike = filterActivities(ACTIVITIES, { bikeId: 'b1', now: NOW });
  assert.deepEqual(byBike.map((item) => item.id), ['a1', 'a3']);

  const byPeriod = filterActivities(ACTIVITIES, { periodDays: 30, now: NOW });
  assert.deepEqual(byPeriod.map((item) => item.id), ['a1', 'a2']);

  const byQuery = filterActivities(ACTIVITIES, { query: 'gravel', now: NOW });
  assert.deepEqual(byQuery.map((item) => item.id), ['a2']);

  const byNotes = filterActivities(ACTIVITIES, { query: 'z2', now: NOW });
  assert.deepEqual(byNotes.map((item) => item.id), ['a1']);
});

test('filterActivities mengurutkan aktivitas terbaru lebih dulu', () => {
  const result = filterActivities(ACTIVITIES, { now: NOW });
  assert.deepEqual(result.map((item) => item.id), ['a1', 'a2', 'a3']);
});

test('summarizeActivities menghitung total dan rata-rata', () => {
  const summary = summarizeActivities(ACTIVITIES);

  assert.equal(summary.rideCount, 3);
  assert.equal(summary.totalDistanceKm, 120);
  assert.equal(summary.totalElevationM, 1800);
  assert.equal(summary.totalDurationMinutes, 315);
  assert.equal(summary.averageDistanceKm, 40);
  assert.equal(summary.longestRideKm, 60);
});

test('summarizeActivities mengembalikan nol untuk daftar kosong', () => {
  const summary = summarizeActivities([]);
  assert.equal(summary.rideCount, 0);
  assert.equal(summary.totalDistanceKm, 0);
  assert.equal(summary.averageDistanceKm, 0);
  assert.equal(summary.longestRideKm, 0);
});

test('buildMonthlyDistanceSeries mengelompokkan jarak per bulan', () => {
  const series = buildMonthlyDistanceSeries(ACTIVITIES, { months: 6, now: NOW });

  assert.equal(series.length, 6);
  assert.deepEqual(
    series.map((point) => point.month),
    ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']
  );

  const november = series.find((point) => point.month === '2026-11');
  const december = series.find((point) => point.month === '2026-12');
  assert.equal(november?.distanceKm, 60);
  assert.equal(november?.rideCount, 1);
  assert.equal(december?.distanceKm, 40);
  assert.equal(december?.rideCount, 1);
  assert.equal(series[0].distanceKm, 0);
});
