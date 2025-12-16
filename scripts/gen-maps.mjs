import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('public/assets/maps');
fs.mkdirSync(outDir, { recursive: true });

const TILE = {
  SOLID: 1,
  HAZARD: 2,
  ONEWAY: 3,
  DECO: 4,
};

const W = 60;
const H = 34;

function emptyLayer() {
  return Array.from({ length: W * H }, () => 0);
}

function set(layer, x, y, gid) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  layer[y * W + x] = gid;
}

function rect(layer, x0, y0, w, h, gid) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(layer, x, y, gid);
}

function borders(solids) {
  for (let x = 0; x < W; x++) set(solids, x, H - 1, TILE.SOLID);
  for (let y = 0; y < H; y++) {
    set(solids, 0, y, TILE.SOLID);
    set(solids, W - 1, y, TILE.SOLID);
  }
}

function platform(solids, x0, y, w) {
  for (let x = x0; x < x0 + w; x++) set(solids, x, y, TILE.SOLID);
}

function onewayPlatform(solids, x0, y, w) {
  for (let x = x0; x < x0 + w; x++) set(solids, x, y, TILE.ONEWAY);
}

function ambientDeco(deco) {
  // Light, readable background texture that doesn't affect collision.
  for (let x = 2; x < W - 2; x += 4) {
    set(deco, x, 4, TILE.DECO);
    if (x % 8 === 2) set(deco, x, 10, TILE.DECO);
  }
  for (let y = 8; y < H - 4; y += 6) {
    set(deco, 3, y, TILE.DECO);
    set(deco, W - 4, y, TILE.DECO);
  }
}

function spikes(haz, x0, y, w) {
  for (let x = x0; x < x0 + w; x++) set(haz, x, y, TILE.HAZARD);
}

function doorObject({ x, y, w = 24, h = 32, targetRoom, targetSpawn, requires = '' }) {
  const properties = [
    { name: 'targetRoom', type: 'string', value: targetRoom },
    { name: 'targetSpawn', type: 'string', value: targetSpawn },
  ];
  if (requires) properties.push({ name: 'requires', type: 'string', value: requires });

  return {
    id: Math.floor(Math.random() * 1_000_000),
    name: '',
    type: '',
    x,
    y,
    width: w,
    height: h,
    rotation: 0,
    visible: true,
    properties,
  };
}

function pointObject({ name, x, y }) {
  return {
    id: Math.floor(Math.random() * 1_000_000),
    name,
    type: 'point',
    x,
    y,
    width: 0,
    height: 0,
    rotation: 0,
    visible: true,
    point: true,
    properties: [],
  };
}

function checkpointObject({ spawnName, x, y }) {
  return {
    id: Math.floor(Math.random() * 1_000_000),
    name: 'checkpoint',
    type: '',
    x,
    y,
    width: 18,
    height: 30,
    rotation: 0,
    visible: true,
    properties: [{ name: 'spawnName', type: 'string', value: spawnName }],
  };
}

function coinObject({ x, y }) {
  return {
    id: Math.floor(Math.random() * 1_000_000),
    name: 'coin',
    type: '',
    x,
    y,
    width: 0,
    height: 0,
    rotation: 0,
    visible: true,
    point: true,
    properties: [],
  };
}

function pickupObject({ name, x, y }) {
  return {
    id: Math.floor(Math.random() * 1_000_000),
    name,
    type: '',
    x,
    y,
    width: 0,
    height: 0,
    rotation: 0,
    visible: true,
    point: true,
    properties: [],
  };
}

function makeMap({ key, solids, hazards, deco, doors = [], spawns = [], checkpoints = [], coins = [], pickups = [] }) {
  const layers = [];

  layers.push({
    id: 1,
    name: 'Deco',
    type: 'tilelayer',
    visible: true,
    opacity: 1,
    x: 0,
    y: 0,
    width: W,
    height: H,
    data: deco,
  });

  layers.push({
    id: 2,
    name: 'Solids',
    type: 'tilelayer',
    visible: true,
    opacity: 1,
    x: 0,
    y: 0,
    width: W,
    height: H,
    data: solids,
  });

  layers.push({
    id: 3,
    name: 'Hazards',
    type: 'tilelayer',
    visible: true,
    opacity: 1,
    x: 0,
    y: 0,
    width: W,
    height: H,
    data: hazards,
  });

  layers.push({
    id: 4,
    name: 'Spawns',
    type: 'objectgroup',
    visible: true,
    opacity: 1,
    x: 0,
    y: 0,
    objects: spawns,
  });

  layers.push({
    id: 5,
    name: 'Doors',
    type: 'objectgroup',
    visible: true,
    opacity: 1,
    x: 0,
    y: 0,
    objects: doors,
  });

  layers.push({
    id: 6,
    name: 'Checkpoints',
    type: 'objectgroup',
    visible: true,
    opacity: 1,
    x: 0,
    y: 0,
    objects: checkpoints,
  });

  layers.push({
    id: 7,
    name: 'Coins',
    type: 'objectgroup',
    visible: true,
    opacity: 1,
    x: 0,
    y: 0,
    objects: coins,
  });

  layers.push({
    id: 8,
    name: 'Pickups',
    type: 'objectgroup',
    visible: true,
    opacity: 1,
    x: 0,
    y: 0,
    objects: pickups,
  });

  const map = {
    compressionlevel: -1,
    height: H,
    width: W,
    infinite: false,
    layers,
    nextlayerid: 9,
    nextobjectid: 1,
    orientation: 'orthogonal',
    renderorder: 'right-down',
    tiledversion: '1.10.2',
    tileheight: 16,
    tilewidth: 16,
    type: 'map',
    version: '1.10',
    tilesets: [
      {
        columns: 4,
        firstgid: 1,
        image: 'tiles.png',
        imageheight: 16,
        imagewidth: 64,
        margin: 0,
        name: 'tiles',
        spacing: 0,
        tilecount: 4,
        tileheight: 16,
        tilewidth: 16,
      },
    ],
  };

  const outPath = path.join(outDir, `${key}.json`);
  fs.writeFileSync(outPath, JSON.stringify(map));
}

// ROOM: hub
{
  const solids = emptyLayer();
  const hazards = emptyLayer();
  const deco = emptyLayer();
  borders(solids);
  ambientDeco(deco);

  // central floor + pillars (hub landmark)
  rect(solids, 6, 26, 48, 2, TILE.SOLID);
  rect(solids, 14, 20, 6, 1, TILE.SOLID);
  rect(solids, 40, 20, 6, 1, TILE.SOLID);
  onewayPlatform(solids, 26, 16, 8);

  // small upper ledges that read as exits
  platform(solids, 6, 14, 8);
  platform(solids, 46, 14, 8);

  // safe little pit with spikes for readability
  rect(solids, 24, 31, 12, 2, 0);
  spikes(hazards, 25, 33, 10);

  const spawns = [
    pointObject({ name: 'start', x: 120, y: 360 }),
    pointObject({ name: 'fromLeft', x: 88, y: 360 }),
    pointObject({ name: 'fromRight', x: 864, y: 360 }),
    pointObject({ name: 'fromUp', x: 480, y: 120 }),
    pointObject({ name: 'fromBoss', x: 448, y: 360 }),
  ];

  const doors = [
    doorObject({ x: 16, y: 352, targetRoom: 'left1', targetSpawn: 'fromHub' }),
    doorObject({ x: (W * 16) - 16 - 24, y: 352, targetRoom: 'right1', targetSpawn: 'fromHub' }),
    doorObject({ x: 468, y: 32, w: 24, h: 28, targetRoom: 'upper1', targetSpawn: 'fromHub' }),
    // boss shortcut (keeps iteration/testing snappy)
    doorObject({ x: 432, y: 352, targetRoom: 'boss_ante', targetSpawn: 'fromHub' }),
  ];

  const checkpoints = [checkpointObject({ spawnName: 'start', x: 480, y: 352 })];

  const coins = [coinObject({ x: 480, y: 240 }), coinObject({ x: 256, y: 208 }), coinObject({ x: 704, y: 208 })];

  makeMap({ key: 'hub', solids, hazards, deco, doors, spawns, checkpoints, coins });
}

// ROOM: left1 (combat-ish platforms)
{
  const solids = emptyLayer();
  const hazards = emptyLayer();
  const deco = emptyLayer();
  borders(solids);
  ambientDeco(deco);

  rect(solids, 4, 28, 22, 2, TILE.SOLID);
  onewayPlatform(solids, 14, 22, 12);
  platform(solids, 30, 25, 10);
  platform(solids, 42, 20, 12);

  // safer "mainline" ramp back down
  onewayPlatform(solids, 24, 24, 6);

  spikes(hazards, 6, 33, 6);

  const spawns = [
    pointObject({ name: 'fromHub', x: 64, y: 360 }),
    pointObject({ name: 'fromLeft2', x: 864, y: 280 }),
  ];

  const doors = [
    doorObject({ x: (W * 16) - 16 - 24, y: 336, targetRoom: 'hub', targetSpawn: 'fromLeft' }),
    doorObject({ x: 16, y: 256, targetRoom: 'left2_ability', targetSpawn: 'fromLeft1' }),
  ];

  const coins = [coinObject({ x: 520, y: 290 }), coinObject({ x: 700, y: 210 })];

  makeMap({ key: 'left1', solids, hazards, deco, doors, spawns, coins });
}

// ROOM: left2_ability (wall-jump well + ability)
{
  const solids = emptyLayer();
  const hazards = emptyLayer();
  const deco = emptyLayer();
  borders(solids);
  ambientDeco(deco);

  // tall well (teaches wall slide/jump)
  rect(solids, 18, 10, 2, 22, TILE.SOLID);
  rect(solids, 30, 10, 2, 22, TILE.SOLID);
  rect(solids, 18, 32, 14, 1, TILE.SOLID);
  onewayPlatform(solids, 6, 24, 10);
  platform(solids, 38, 18, 12);

  // mid ledges inside well
  onewayPlatform(solids, 20, 20, 6);
  onewayPlatform(solids, 24, 16, 6);

  spikes(hazards, 20, 33, 10);

  const spawns = [
    pointObject({ name: 'fromLeft1', x: 864, y: 280 }),
    pointObject({ name: 'toHub', x: 80, y: 180 }),
  ];

  const doors = [
    doorObject({ x: (W * 16) - 16 - 24, y: 256, targetRoom: 'left1', targetSpawn: 'fromLeft2' }),
    doorObject({ x: 16, y: 144, targetRoom: 'upper2_loop', targetSpawn: 'fromLeft2' }),
  ];

  const pickups = [pickupObject({ name: 'threadDash', x: 24 * 16, y: 12 * 16 })];
  const coins = [coinObject({ x: 24 * 16, y: 17 * 16 }), coinObject({ x: 44 * 16, y: 16 * 16 })];

  makeMap({ key: 'left2_ability', solids, hazards, deco, doors, spawns, coins, pickups });
}

// ROOM: right1 (gated door to right2)
{
  const solids = emptyLayer();
  const hazards = emptyLayer();
  const deco = emptyLayer();
  borders(solids);
  ambientDeco(deco);

  rect(solids, 8, 28, 44, 2, TILE.SOLID);
  onewayPlatform(solids, 12, 22, 12);
  platform(solids, 30, 20, 10);
  onewayPlatform(solids, 44, 24, 8);

  // upper "shortcut" route (later ties in with the loop)
  platform(solids, 20, 14, 8);
  onewayPlatform(solids, 30, 14, 8);

  // small spike channel
  rect(solids, 26, 31, 8, 2, 0);
  spikes(hazards, 26, 33, 8);

  const spawns = [
    pointObject({ name: 'fromHub', x: 96, y: 360 }),
    pointObject({ name: 'fromGate', x: 864, y: 360 }),
    pointObject({ name: 'fromLoop', x: 480, y: 96 }),
  ];

  const doors = [
    doorObject({ x: 16, y: 336, targetRoom: 'hub', targetSpawn: 'fromRight' }),
    doorObject({ x: (W * 16) - 16 - 24, y: 336, targetRoom: 'right2_gate', targetSpawn: 'fromRight1', requires: 'threadDash' }),
    doorObject({ x: 468, y: 32, w: 24, h: 28, targetRoom: 'upper2_loop', targetSpawn: 'fromRight1' }),
  ];

  const checkpoints = [checkpointObject({ spawnName: 'fromHub', x: 480, y: 352 })];
  const coins = [coinObject({ x: 18 * 16, y: 18 * 16 }), coinObject({ x: 34 * 16, y: 16 * 16 }), coinObject({ x: 46 * 16, y: 22 * 16 })];

  makeMap({ key: 'right1', solids, hazards, deco, doors, spawns, checkpoints, coins });
}

// ROOM: right2_gate (requires ability, leads to boss ante)
{
  const solids = emptyLayer();
  const hazards = emptyLayer();
  const deco = emptyLayer();
  borders(solids);
  ambientDeco(deco);

  rect(solids, 6, 28, 48, 2, TILE.SOLID);
  onewayPlatform(solids, 14, 22, 12);
  onewayPlatform(solids, 34, 22, 12);
  platform(solids, 26, 16, 8);

  // small "Thread Dash" gap teaching moment
  rect(solids, 26, 27, 8, 1, 0);

  spikes(hazards, 8, 33, 6);
  spikes(hazards, 46, 33, 6);

  const spawns = [
    pointObject({ name: 'fromRight1', x: 96, y: 360 }),
    pointObject({ name: 'fromBoss', x: 864, y: 360 }),
  ];

  const doors = [
    doorObject({ x: 16, y: 336, targetRoom: 'right1', targetSpawn: 'fromGate' }),
    doorObject({ x: (W * 16) - 16 - 24, y: 336, targetRoom: 'boss_ante', targetSpawn: 'fromGate' }),
  ];

  const coins = [coinObject({ x: 30 * 16, y: 14 * 16 })];

  makeMap({ key: 'right2_gate', solids, hazards, deco, doors, spawns, coins });
}

// ROOM: upper1 (short climb back to hub)
{
  const solids = emptyLayer();
  const hazards = emptyLayer();
  const deco = emptyLayer();
  borders(solids);
  ambientDeco(deco);

  rect(solids, 10, 30, 40, 2, TILE.SOLID);
  onewayPlatform(solids, 14, 24, 10);
  onewayPlatform(solids, 34, 20, 10);
  platform(solids, 20, 16, 8);

  const spawns = [
    pointObject({ name: 'fromHub', x: 480, y: 420 }),
    pointObject({ name: 'fromLoop', x: 96, y: 240 }),
  ];

  const doors = [
    doorObject({ x: 468, y: (H * 16) - 16 - 32, targetRoom: 'hub', targetSpawn: 'fromUp' }),
    doorObject({ x: 16, y: 208, targetRoom: 'upper2_loop', targetSpawn: 'fromUpper1' }),
  ];

  const coins = [coinObject({ x: 38 * 16, y: 18 * 16 }), coinObject({ x: 22 * 16, y: 14 * 16 })];

  makeMap({ key: 'upper1', solids, hazards, deco, doors, spawns, coins });
}

// ROOM: upper2_loop (connects left2, upper1, right1)
{
  const solids = emptyLayer();
  const hazards = emptyLayer();
  const deco = emptyLayer();
  borders(solids);
  ambientDeco(deco);

  rect(solids, 6, 28, 48, 2, TILE.SOLID);
  onewayPlatform(solids, 10, 22, 10);
  platform(solids, 24, 18, 12);
  onewayPlatform(solids, 42, 22, 10);

  // ceiling hazards for variety
  spikes(hazards, 26, 6, 8);

  const spawns = [
    pointObject({ name: 'fromLeft2', x: 96, y: 360 }),
    pointObject({ name: 'fromUpper1', x: 864, y: 260 }),
    pointObject({ name: 'fromRight1', x: 480, y: 420 }),
  ];

  const doors = [
    doorObject({ x: 16, y: 336, targetRoom: 'left2_ability', targetSpawn: 'toHub' }),
    doorObject({ x: (W * 16) - 16 - 24, y: 240, targetRoom: 'upper1', targetSpawn: 'fromLoop' }),
    doorObject({ x: 468, y: (H * 16) - 16 - 32, targetRoom: 'right1', targetSpawn: 'fromLoop' }),
  ];

  const coins = [coinObject({ x: 30 * 16, y: 16 * 16 }), coinObject({ x: 14 * 16, y: 20 * 16 })];

  makeMap({ key: 'upper2_loop', solids, hazards, deco, doors, spawns, coins });
}

// ROOM: boss_ante (arena pre-room)
{
  const solids = emptyLayer();
  const hazards = emptyLayer();
  const deco = emptyLayer();
  borders(solids);
  ambientDeco(deco);

  rect(solids, 4, 28, 52, 2, TILE.SOLID);
  rect(solids, 10, 18, 40, 1, TILE.SOLID);
  onewayPlatform(solids, 14, 22, 10);
  onewayPlatform(solids, 36, 22, 10);

  // arena "columns" for cover/telegraph readability later
  rect(solids, 20, 24, 2, 4, TILE.SOLID);
  rect(solids, 38, 24, 2, 4, TILE.SOLID);

  spikes(hazards, 30, 33, 2);

  const spawns = [
    pointObject({ name: 'fromGate', x: 96, y: 360 }),
    pointObject({ name: 'fromHub', x: 864, y: 360 }),
    pointObject({ name: 'bossCheckpoint', x: 480, y: 360 }),
  ];

  const doors = [
    doorObject({ x: 16, y: 336, targetRoom: 'right2_gate', targetSpawn: 'fromBoss' }),
    doorObject({ x: (W * 16) - 16 - 24, y: 336, targetRoom: 'hub', targetSpawn: 'fromBoss' }),
  ];

  const checkpoints = [checkpointObject({ spawnName: 'bossCheckpoint', x: 480, y: 352 })];
  const coins = [coinObject({ x: 480, y: 240 })];

  makeMap({ key: 'boss_ante', solids, hazards, deco, doors, spawns, checkpoints, coins });
}

console.log('Generated maps:', fs.readdirSync(outDir).filter((f) => f.endsWith('.json')).length);
