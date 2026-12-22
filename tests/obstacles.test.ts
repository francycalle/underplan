import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BOARD_CONFIG,
  canPlaceChannel,
  findCollisions,
  generateTileMatrix,
  getObstacleCells,
  isChannelPlacementBlocked,
} from '../src/lib/geometry.ts';
import type { BoardConfig, DeskObstacle, PlacedChannel } from '../src/lib/types.ts';

const alex: DeskObstacle = { id: 'alex', kind: 'cabinet', label: 'IKEA ALEX', xMm: 0, yMm: 0, widthMm: 360, depthMm: 580 };
const cfg: BoardConfig = { ...DEFAULT_BOARD_CONFIG, obstacles: [alex] }; // 25mm pitch, 8x8 tiles, 6x3

const straight = (x: number, y: number): PlacedChannel => ({
  id: `s-${x}-${y}`, kind: 'straight', length: 2, position: { x, y }, rotation: 0, category: 'power',
});

test('obstacle cells: partial overlap blocks the whole cell', () => {
  // 360mm / 25 = 14.4 → cells 0..14; 580 / 25 = 23.2 → cells 0..23
  const cells = getObstacleCells(alex, 25);
  assert.equal(cells.length, 15 * 24);
  // Exact boundary does not spill into the next cell
  assert.equal(getObstacleCells({ ...alex, widthMm: 200, depthMm: 25 }, 25).length, 8);
  // Can extend past the board edge (negative coords allowed)
  assert.ok(getObstacleCells({ ...alex, xMm: -30, widthMm: 40 }, 25).some((c) => c.x === -2));
});

test('fit off: tiles fully under an obstacle are removed, partial ones kept', () => {
  const full = generateTileMatrix(DEFAULT_BOARD_CONFIG).length; // 18
  const tiles = generateTileMatrix({ ...cfg, fitTilesToObstacles: false });
  // ALEX covers cols 0..14, rows 0..23 → tiles (0,0),(1,0)? col1 = holes 8..15 → hole 15 free → kept.
  // Only tile column 0 (holes 0..7) is fully covered, for all 3 rows.
  assert.equal(tiles.length, full - 3);
  assert.ok(!tiles.some((t) => t.col === 0));
  assert.equal(generateTileMatrix(DEFAULT_BOARD_CONFIG).length, full);
});

test('fit on (default): tiles re-cut along obstacle edges, none half-covered, free area fully tiled', () => {
  const leg: DeskObstacle = { id: 'leg', kind: 'leg', label: 'Leg', xMm: -20, yMm: 0, widthMm: 70, depthMm: 600 };
  const c: BoardConfig = { ...cfg, obstacles: [leg, { ...alex, xMm: 800 }] };
  const blocked = new Set<string>();
  for (const o of c.obstacles!) for (const p of getObstacleCells(o, 25)) blocked.add(`${p.x},${p.y}`);

  const tiles = generateTileMatrix(c);
  const covered = new Set<string>();
  for (const t of tiles) {
    assert.ok(t.widthHoles <= 8 && t.heightHoles <= 8);
    for (let y = t.originHoleY; y < t.originHoleY + t.heightHoles; y++)
      for (let x = t.originHoleX; x < t.originHoleX + t.widthHoles; x++) {
        assert.ok(!blocked.has(`${x},${y}`), `tile ${t.id} overlaps obstacle at ${x},${y}`);
        covered.add(`${x},${y}`);
      }
  }
  // Every free cell of the 48x24 board is covered exactly once
  let free = 0;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 48; x++) if (!blocked.has(`${x},${y}`)) free++;
  assert.equal(covered.size, free);
  assert.equal(tiles.reduce((n, t) => n + t.widthHoles * t.heightHoles, 0), free);
});

test('channels on obstacles are invalid / colliding', () => {
  const onAlex = straight(2, 2);
  const free = straight(30, 2);
  assert.equal(canPlaceChannel(onAlex, [], cfg).isValid, false);
  assert.ok(canPlaceChannel(onAlex, [], cfg).collidingWithIds.includes('alex'));
  assert.equal(canPlaceChannel(free, [], cfg).isValid, true);
  assert.equal(isChannelPlacementBlocked(onAlex, cfg), true);
  assert.equal(isChannelPlacementBlocked(free, cfg), false);

  const res = findCollisions([onAlex, free], cfg);
  assert.deepEqual(res.collidingChannelIds, [[onAlex.id, 'alex']]);
  // Without config, legacy behaviour is unchanged
  assert.equal(findCollisions([onAlex, free]).hasCollision, false);
});
