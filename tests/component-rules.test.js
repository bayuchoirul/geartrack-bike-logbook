import test from 'node:test';
import assert from 'node:assert/strict';
import { buildComponentRuleMatrix, resolveRuleStatus } from '../public/js/domain/component-rules.js';

const chainRule = {
  id: 'rule-chain',
  categoryName: 'Chain',
  badgeLabel: 'DRIVETRAIN',
  description: 'Rantai transmisi',
  lifespanKm: 3000,
  warnThresholdPct: 75,
  critThresholdPct: 90,
};

const bike = {
  id: 'b1',
  userId: 'u1',
  name: 'Polygon Path',
  brandModel: '',
  totalOdometerKm: 7250,
  isArchived: false,
};

test('buildComponentRuleMatrix memakai komponen terpasang sebagai acuan odometer', () => {
  const rows = buildComponentRuleMatrix({
    bikes: [bike],
    components: [
      {
        id: 'c1',
        userId: 'u1',
        bikeId: 'b1',
        name: 'Shimano Chain CN-HG601',
        category: 'Drivetrain',
        installedOdometerKm: 5000,
        lifespanKm: 3000,
        isArchived: false,
      },
    ],
    entries: [],
    rules: [chainRule],
  });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].usedKm, 2250);
  assert.equal(rows[0].remainingKm, 750);
  assert.equal(rows[0].wearPercentage, 75);
  assert.equal(rows[0].status, 'warning');
});

test('buildComponentRuleMatrix jatuh ke transaksi servis terakhir bila komponen tidak ada', () => {
  const rows = buildComponentRuleMatrix({
    bikes: [bike],
    components: [],
    entries: [
      {
        id: 'l1',
        userId: 'u1',
        bikeId: 'b1',
        title: 'Chain replacement',
        category: 'Drivetrain',
        cost: 350000,
        date: '2026-10-01',
        distanceKm: 6000,
      },
    ],
    rules: [chainRule],
  });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].usedKm, 1250);
  assert.equal(rows[0].wearPercentage, 41.7);
  assert.equal(rows[0].status, 'good');
});

test('buildComponentRuleMatrix memfilter sepeda arsip, kategori, dan pencarian', () => {
  const archivedBike = { ...bike, id: 'b2', name: 'Bike Arsip', isArchived: true };

  const base = {
    bikes: [bike, archivedBike],
    components: [],
    entries: [],
    rules: [chainRule],
  };

  assert.equal(buildComponentRuleMatrix(base).length, 1);
  assert.equal(buildComponentRuleMatrix({ ...base, category: 'drivetrain' }).length, 1);
  assert.equal(buildComponentRuleMatrix({ ...base, category: 'Brakes' }).length, 0);
  assert.equal(buildComponentRuleMatrix({ ...base, query: 'polygon' }).length, 1);
  assert.equal(buildComponentRuleMatrix({ ...base, query: 'tidak-ada' }).length, 0);
});

test('buildComponentRuleMatrix mencocokkan kategori komponen dengan badge aturan', () => {
  const rows = buildComponentRuleMatrix({
    bikes: [bike],
    components: [
      {
        id: 'c9',
        userId: 'u1',
        bikeId: 'b1',
        name: 'Rantai Baja',
        category: 'Drivetrain',
        installedOdometerKm: 6000,
        lifespanKm: 3000,
        isArchived: false,
      },
    ],
    entries: [],
    rules: [chainRule],
  });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].usedKm, 1250);
});

test('resolveRuleStatus menghormati ambang batas aturan komponen', () => {
  assert.equal(resolveRuleStatus(74, chainRule), 'good');
  assert.equal(resolveRuleStatus(75, chainRule), 'warning');
  assert.equal(resolveRuleStatus(90, chainRule), 'critical');
  assert.equal(resolveRuleStatus(100, chainRule), 'overdue');
  assert.equal(resolveRuleStatus(133.3, chainRule), 'overdue');
});
