import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMaintenanceForecast,
  calculateRideRate,
  forecastComponentService,
} from '../public/js/domain/maintenance-forecast.js';

const NOW = '2026-12-03';

test('calculateRideRate hanya menghitung aktivitas di dalam jendela waktu', () => {
  const rate = calculateRideRate(
    [
      { id: 'a1', bikeId: 'b1', date: '2026-11-20', distanceKm: 100 },
      { id: 'a2', bikeId: 'b1', date: '2026-11-25', distanceKm: 50 },
      { id: 'a3', bikeId: 'b1', date: '2026-01-01', distanceKm: 999 },
    ],
    { windowDays: 30, now: NOW }
  );

  assert.equal(rate.totalKm, 150);
  assert.equal(rate.activityCount, 2);
  assert.equal(rate.averageDailyKm, 5);
  assert.equal(rate.windowDays, 30);
});

test('forecastComponentService memperkirakan hari dan tanggal servis', () => {
  const forecast = forecastComponentService(
    {
      id: 'c1',
      name: 'Shimano Chain',
      category: 'Drivetrain',
      distanceUsedKm: 2250,
      remainingKm: 750,
      lifespanKm: 3000,
      wearPercentage: 75,
      status: 'warning',
      needsAttention: true,
    },
    { averageDailyKm: 5, now: NOW }
  );

  const expectedDate = new Date(
    new Date(NOW).getTime() + 150 * 86400000
  )
    .toISOString()
    .slice(0, 10);

  assert.equal(forecast.kmToWarning, 0);
  assert.equal(forecast.kmToService, 750);
  assert.equal(forecast.daysToService, 150);
  assert.equal(forecast.estimatedServiceDate, expectedDate);
});

test('forecastComponentService mengembalikan null tanpa data kecepatan berkendara', () => {
  const forecast = forecastComponentService(
    {
      id: 'c1',
      name: 'Brake Pad',
      category: 'Brakes',
      distanceUsedKm: 100,
      remainingKm: 900,
      lifespanKm: 1000,
      wearPercentage: 10,
      status: 'good',
      needsAttention: false,
    },
    { averageDailyKm: 0, now: NOW }
  );

  assert.equal(forecast.daysToService, null);
  assert.equal(forecast.estimatedServiceDate, null);
});

test('buildMaintenanceForecast mengurutkan servis terdekat dan mengabaikan sepeda arsip', () => {
  const bikes = [
    {
      id: 'b1',
      userId: 'u1',
      name: 'Polygon',
      brandModel: '',
      totalOdometerKm: 7250,
      isArchived: false,
    },
    {
      id: 'b2',
      userId: 'u1',
      name: 'Arsip',
      brandModel: '',
      totalOdometerKm: 9000,
      isArchived: true,
    },
  ];

  const components = [
    {
      id: 'c1',
      userId: 'u1',
      bikeId: 'b1',
      name: 'Chain',
      category: 'Drivetrain',
      installedOdometerKm: 5000,
      lifespanKm: 3000,
      isArchived: false,
    },
    {
      id: 'c2',
      userId: 'u1',
      bikeId: 'b1',
      name: 'Brake Pad',
      category: 'Brakes',
      installedOdometerKm: 7000,
      lifespanKm: 1000,
      isArchived: false,
    },
    {
      id: 'c3',
      userId: 'u1',
      bikeId: 'b2',
      name: 'Chain Arsip',
      category: 'Drivetrain',
      installedOdometerKm: 0,
      lifespanKm: 3000,
      isArchived: false,
    },
  ];

  const activities = [
    { id: 'a1', bikeId: 'b1', date: '2026-11-25', distanceKm: 150 },
  ];

  const forecast = buildMaintenanceForecast({
    bikes,
    components,
    activities,
    windowDays: 30,
    now: NOW,
  });

  assert.equal(forecast.items.length, 2);
  assert.equal(forecast.items[0].id, 'c1');
  assert.equal(forecast.items[0].status, 'warning');
  assert.equal(forecast.items[0].bikeName, 'Polygon');
  assert.equal(forecast.items[1].id, 'c2');
  assert.equal(forecast.items[1].status, 'good');
  assert.equal(forecast.rate.averageDailyKm, 5);

  const limited = buildMaintenanceForecast({
    bikes,
    components,
    activities,
    windowDays: 30,
    limit: 1,
    now: NOW,
  });
  assert.equal(limited.items.length, 1);
});
