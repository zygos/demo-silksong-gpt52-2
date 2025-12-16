import Phaser from 'phaser';
import { loadSave } from '../systems/Save';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Preload' });
  }

  preload(): void {
    const rooms = [
      'hub',
      'left1',
      'left2_ability',
      'right1',
      'right2_gate',
      'upper1',
      'upper2_loop',
      'boss_ante',
    ];
    for (const key of rooms) {
      this.load.tilemapTiledJSON(key, `assets/maps/${key}.json`);
    }
  }

  create(): void {
    // Generate a tiny tileset texture (4 tiles wide) so we can iterate without binary assets.
    // Tile index mapping (gid = index+1):
    // 1: solid
    // 2: hazard
    // 3: one-way
    // 4: deco
    const tileSize = 16;
    const tilesWide = 4;
    const g = this.add.graphics();
    g.clear();

    // Solid: dark stone with subtle inset
    g.fillStyle(0x262631, 1);
    g.fillRect(0, 0, tileSize, tileSize);
    g.fillStyle(0x1c1c24, 1);
    g.fillRect(1, 1, tileSize - 2, tileSize - 2);
    g.fillStyle(0x2f2f3b, 1);
    g.fillRect(2, 2, tileSize - 4, tileSize - 4);

    // Hazard: spikes
    g.fillStyle(0x2a1316, 1);
    g.fillRect(tileSize, 0, tileSize, tileSize);
    g.fillStyle(0xb43b45, 1);
    for (let i = 0; i < 4; i++) {
      const x = tileSize + i * 4;
      g.fillTriangle(x, tileSize, x + 2, 5, x + 4, tileSize);
    }

    // One-way: thin platform strip
    g.fillStyle(0x152a3a, 1);
    g.fillRect(tileSize * 2, 0, tileSize, tileSize);
    g.fillStyle(0x2a6a9a, 1);
    g.fillRect(tileSize * 2, 2, tileSize, 4);

    // Deco: dark decorative tile
    g.fillStyle(0x111118, 1);
    g.fillRect(tileSize * 3, 0, tileSize, tileSize);
    g.fillStyle(0x1c1c24, 1);
    g.fillCircle(tileSize * 3 + 8, 8, 3);

    g.generateTexture('tiles', tileSize * tilesWide, tileSize);
    g.destroy();

    // Small particle texture used for dust/trails.
    const p = this.add.graphics();
    p.fillStyle(0xf2f2ff, 1);
    p.fillCircle(2, 2, 2);
    p.generateTexture('puff', 4, 4);
    p.destroy();

    const save = loadSave();
    this.scene.start('Game', { roomKey: save.checkpoint.roomKey, spawnName: save.checkpoint.spawnName });
  }
}
