import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { InputManager } from '../systems/Input';
import { Tuning } from '../tuning';
import { loadSave, saveGame, type SaveData } from '../systems/Save';

export type HUDData = {
  hp: number;
  maxHp: number;
  dashCooldownRemainingMs: number;
  dashCooldownMs: number;
  dashUnlocked: boolean;
  currency: number;
  roomKey: string;
};

export class GameScene extends Phaser.Scene {
  private inputManager!: InputManager;
  private player!: Player;

  private currentMap?: Phaser.Tilemaps.Tilemap;
  private solids?: Phaser.Tilemaps.TilemapLayer;
  private hazards?: Phaser.Tilemaps.TilemapLayer;
  private deco?: Phaser.Tilemaps.TilemapLayer;

  private solidCollider?: Phaser.Physics.Arcade.Collider;

  private doorZones?: Phaser.GameObjects.Zone[];
  private checkpointZones?: Phaser.GameObjects.Zone[];
  private coinZones?: Phaser.GameObjects.Zone[];
  private abilityZone?: Phaser.GameObjects.Zone;

  private doorHintText?: Phaser.GameObjects.Text;
  private roomLabelText?: Phaser.GameObjects.Text;
  private transitioning = false;

  private save!: SaveData;
  private currentRoomKey = 'hub';

  private juiceParticles?: Phaser.GameObjects.Particles.ParticleEmitter;
  private fog?: Phaser.GameObjects.TileSprite;

  private dashTrailCooldown = 0;

  private dropThroughUntil = 0;
  private cameraOffsetX = 0;

  constructor() {
    super({ key: 'Game' });
  }

  create(data: { roomKey: string; spawnName: string }): void {
    this.inputManager = new InputManager(this);

    this.save = loadSave();

    // Player (created once, repositioned per room)
    this.player = new Player(this, 64, 64);
    this.player.setThreadDashUnlocked(this.save.abilities.threadDash);

    // Background & UI helpers
    this.createBackground();
    this.doorHintText = this.add
      .text(this.scale.width / 2, this.scale.height - 44, '', {
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        fontSize: '14px',
        color: '#f2f2ff',
        backgroundColor: 'rgba(0,0,0,0.35)',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setVisible(false);

    this.roomLabelText = this.add
      .text(this.scale.width / 2, 12, '', {
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        fontSize: '14px',
        color: '#f2f2ff',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setAlpha(0.75);

    this.juiceParticles = this.add.particles(0, 0, 'puff', {
      lifespan: { min: 260, max: 520 },
      speed: { min: 30, max: 120 },
      angle: { min: 180, max: 360 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 0.35, end: 0 },
      quantity: 0,
      frequency: -1,
      blendMode: 'ADD',
    });
    this.juiceParticles.setDepth(1000);

    if (!this.scene.isActive('UI')) {
      this.scene.launch('UI');
    }

    // Load starting room; if a save exists, prefer checkpoint.
    const startRoom = this.save.checkpoint.roomKey || data.roomKey;
    const startSpawn = this.save.checkpoint.spawnName || data.spawnName || 'start';
    this.loadRoom(startRoom, startSpawn, false);

    // Quick reset key
    this.input.keyboard?.on('keydown-R', () => {
      this.save = loadSave();
      this.player.setThreadDashUnlocked(this.save.abilities.threadDash);
      this.loadRoom(this.save.checkpoint.roomKey, this.save.checkpoint.spawnName, true);
    });

    // Clear save (hold Shift+C)
    this.input.keyboard?.on('keydown-C', (ev: KeyboardEvent) => {
      if (!ev.shiftKey) return;
      localStorage.removeItem('silksong_save_v1');
      this.save = loadSave();
      this.player.setThreadDashUnlocked(this.save.abilities.threadDash);
      this.loadRoom(this.save.checkpoint.roomKey, this.save.checkpoint.spawnName, true);
    });
  }

  getHUDData(): HUDData {
    return {
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      dashCooldownRemainingMs: this.player.dashCooldownRemainingMs,
      dashCooldownMs: this.player.dashCooldownMs,
      dashUnlocked: this.save.abilities.threadDash,
      currency: this.save.currency,
      roomKey: this.currentRoomKey,
    };
  }

  update(_time: number, delta: number): void {
    const input = this.inputManager.read();
    const ev = this.player.update(input, delta);

    // Drop-through one-way platforms (Down + Jump)
    if (input.down.isDown && input.jump.justDown) {
      this.dropThroughUntil = this.time.now + 160;
    }

    if (ev.landed) {
      this.emitDust(this.player.sprite.x, this.player.sprite.y + 12, 10);
      this.cameras.main.shake(45, 0.003);
    }
    if (ev.dashed) {
      this.emitDust(this.player.sprite.x - this.player.sprite.body.velocity.x * 0.02, this.player.sprite.y, 12);
      this.cameras.main.shake(55, 0.0045);
    }

    // Dash trail (very light)
    if (this.player.isDashing) {
      this.dashTrailCooldown -= delta;
      if (this.dashTrailCooldown <= 0) {
        this.dashTrailCooldown = 24;
        this.emitDust(
          this.player.sprite.x - this.player.sprite.body.velocity.x * 0.03,
          this.player.sprite.y,
          2,
        );
      }
    } else {
      this.dashTrailCooldown = 0;
    }
    if (ev.dashBlocked) {
      this.cameras.main.shake(35, 0.002);
    }
    if (ev.attacked) {
      this.cameras.main.shake(40, 0.003);
    }

    this.handleDoorInteraction(input);
    this.handleHazards();

    // Clamp fall speed (Arcade maxVelocity sometimes feels “soft”)
    if (this.player.sprite.body.velocity.y > Tuning.player.fall.maxFallSpeed) {
      this.player.sprite.setVelocityY(Tuning.player.fall.maxFallSpeed);
    }

    if (this.fog) {
      const cam = this.cameras.main;
      this.fog.tilePositionX = cam.scrollX * 0.08;
      this.fog.tilePositionY = cam.scrollY * 0.06;
    }

    // Camera look-ahead (subtle)
    const targetOffsetX = Phaser.Math.Clamp(this.player.sprite.body.velocity.x / 4, -90, 90);
    this.cameraOffsetX = Phaser.Math.Linear(this.cameraOffsetX, targetOffsetX, 0.06);
    this.cameras.main.setFollowOffset(this.cameraOffsetX, 0);
  }

  private createBackground(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    const bg = this.add.graphics();
    bg.fillStyle(0x0b0b0f, 1);
    bg.fillRect(0, 0, w, h);
    bg.fillStyle(0x10101a, 1);
    bg.fillRect(0, 0, w, h * 0.6);
    bg.setScrollFactor(0);
    bg.setDepth(-1000);

    // Subtle drifting particles
    const particles = this.add.particles(0, 0, 'puff', {
      x: { min: 0, max: w },
      y: { min: 0, max: h },
      lifespan: { min: 2500, max: 5200 },
      speedX: { min: -8, max: 8 },
      speedY: { min: -14, max: -6 },
      scale: { start: 0.6, end: 0 },
      alpha: { start: 0.08, end: 0 },
      quantity: 1,
      frequency: 180,
      blendMode: 'ADD',
    });
    particles.setScrollFactor(0);
    particles.setDepth(-999);

    // Low-frequency parallax fog (very subtle) using the puff texture.
    this.fog = this.add.tileSprite(0, 0, w, h, 'puff').setOrigin(0, 0);
    this.fog.setTint(0x2a2a33);
    this.fog.setAlpha(0.18);
    this.fog.setScrollFactor(0);
    this.fog.setDepth(-998);
  }

  private clearRoom(): void {
    this.solidCollider?.destroy();
    this.solidCollider = undefined;

    this.solids?.destroy();
    this.hazards?.destroy();
    this.deco?.destroy();
    this.solids = undefined;
    this.hazards = undefined;
    this.deco = undefined;

    this.currentMap?.destroy();
    this.currentMap = undefined;

    this.doorZones?.forEach((z) => {
      const vis = z.data?.get('visual');
      if (vis && typeof (vis as { destroy: () => void }).destroy === 'function') (vis as { destroy: () => void }).destroy();
      z.destroy();
    });

    this.checkpointZones?.forEach((z) => {
      const vis = z.data?.get('visual');
      if (vis && typeof (vis as { destroy: () => void }).destroy === 'function') (vis as { destroy: () => void }).destroy();
      z.destroy();
    });

    this.coinZones?.forEach((z) => {
      const vis = z.data?.get('visual');
      if (vis && typeof (vis as { destroy: () => void }).destroy === 'function') (vis as { destroy: () => void }).destroy();
      z.destroy();
    });

    if (this.abilityZone) {
      const vis = this.abilityZone.data?.get('visual');
      if (vis && typeof (vis as { destroy: () => void }).destroy === 'function') (vis as { destroy: () => void }).destroy();
      this.abilityZone.destroy();
    }
    this.doorZones = undefined;
    this.checkpointZones = undefined;
    this.coinZones = undefined;
    this.abilityZone = undefined;
  }

  private loadRoom(mapKey: string, spawnName: string, withFade: boolean): void {
    const doLoad = () => {
      this.clearRoom();

      this.currentRoomKey = mapKey;
      this.roomLabelText?.setText(mapKey.replaceAll('_', ' '));

      const map = this.make.tilemap({ key: mapKey });
      const tileset = map.addTilesetImage('tiles', 'tiles');
      if (!tileset) throw new Error('Tileset not found');

      this.currentMap = map;

      this.deco = map.createLayer('Deco', tileset, 0, 0) ?? undefined;
      this.solids = map.createLayer('Solids', tileset, 0, 0) ?? undefined;
      this.hazards = map.createLayer('Hazards', tileset, 0, 0) ?? undefined;

      if (!this.solids) throw new Error(`Missing Solids layer in ${mapKey}`);
      // 1 = solid, 3 = one-way platform
      this.solids.setCollision([1, 3]);
      this.solids.forEachTile((t) => {
        if (t.index === 3) {
          // Collide only on the top face.
          t.setCollision(false, false, true, false);
        }
      });

      // World & camera bounds
      this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
      this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
      this.cameras.main.startFollow(this.player.sprite, true, Tuning.camera.lerpX, Tuning.camera.lerpY);
      this.cameras.main.setDeadzone(Tuning.camera.deadzoneWidth, Tuning.camera.deadzoneHeight);

      // (Re)wire collisions with one-way handling.
      this.solidCollider = this.physics.add.collider(
        this.player.sprite,
        this.solids,
        undefined,
        (_sprite, tile) => {
          const t = tile as Phaser.Tilemaps.Tile;
          if (t.index !== 3) return true;
          const body = this.player.sprite.body;
          if (this.time.now < this.dropThroughUntil) return false;
          // Allow landing on one-way when falling and approaching from above.
          const prevBottom = body.prev.y + body.height;
          const tileTop = t.getTop();
          return body.velocity.y >= 0 && prevBottom <= tileTop + 2;
        },
        this,
      );

      // Spawn
      const spawn = this.findObjectPoint(map, 'Spawns', spawnName) ?? { x: 64, y: 64 };
      this.player.sprite.setPosition(spawn.x, spawn.y);
      this.player.sprite.setVelocity(0, 0);

      // Doors, checkpoints, coins, pickup
      this.createDoorZones(map);
      this.createCheckpoints(map, mapKey);
      this.createCoins(map);
      this.createAbilityPickup(map);

      // Save current room as “last checkpoint room” only when in a checkpoint.
      // Here we just ensure the current room key is tracked for transitions.
      this.player.sprite.setData('roomKey', mapKey);
    };

    if (!withFade) {
      doLoad();
      return;
    }

    if (this.transitioning) return;
    this.transitioning = true;
    this.cameras.main.fadeOut(140, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      doLoad();
      this.cameras.main.fadeIn(140, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, () => {
        this.transitioning = false;
      });
    });
  }

  private emitDust(x: number, y: number, count: number): void {
    if (!this.juiceParticles) return;
    this.juiceParticles.emitParticleAt(x, y, count);
  }

  private findObjectPoint(map: Phaser.Tilemaps.Tilemap, layerName: string, objectName: string): { x: number; y: number } | null {
    const layer = map.getObjectLayer(layerName);
    const obj = layer?.objects.find((o) => o.name === objectName);
    if (!obj) return null;
    // Tiled object origin is top-left for rectangles; for points, x/y is exact.
    return { x: (obj.x ?? 0), y: (obj.y ?? 0) };
  }

  private createDoorZones(map: Phaser.Tilemaps.Tilemap): void {
    const layer = map.getObjectLayer('Doors');
    if (!layer) return;

    this.doorZones = layer.objects.map((o) => {
      const z = this.add.zone((o.x ?? 0) + (o.width ?? 0) / 2, (o.y ?? 0) + (o.height ?? 0) / 2, o.width ?? 16, o.height ?? 32);
      this.physics.add.existing(z, true);

      const props = (o.properties ?? []) as Array<{ name: string; value: unknown }>;
      const targetRoom = String(props.find((p) => p.name === 'targetRoom')?.value ?? 'hub');
      const targetSpawn = String(props.find((p) => p.name === 'targetSpawn')?.value ?? 'start');
      const requires = String(props.find((p) => p.name === 'requires')?.value ?? '');

  // Visual frame to make doors readable.
  const g = this.add.graphics();
  const locked = requires === 'threadDash' && !this.save.abilities.threadDash;
  const color = locked ? 0xb43b45 : 0x9bd3ff;
  g.lineStyle(2, color, locked ? 0.65 : 0.8);
  g.strokeRoundedRect((o.x ?? 0) + 2, (o.y ?? 0) + 2, (o.width ?? 16) - 4, (o.height ?? 32) - 4, 6);
  g.setBlendMode(Phaser.BlendModes.ADD);
  g.setDepth(900);
  z.data?.set('visual', g);

      z.setDataEnabled();
      z.data?.set('targetRoom', targetRoom);
      z.data?.set('targetSpawn', targetSpawn);
      z.data?.set('requires', requires);
      return z;
    });
  }

  private createCheckpoints(map: Phaser.Tilemaps.Tilemap, roomKey: string): void {
    const layer = map.getObjectLayer('Checkpoints');
    if (!layer) return;

    this.checkpointZones = layer.objects.map((o) => {
      const z = this.add.zone((o.x ?? 0) + (o.width ?? 0) / 2, (o.y ?? 0) + (o.height ?? 0) / 2, o.width ?? 18, o.height ?? 30);
      this.physics.add.existing(z, true);

      const props = (o.properties ?? []) as Array<{ name: string; value: unknown }>;
      const spawnName = String(props.find((p) => p.name === 'spawnName')?.value ?? 'start');
      z.setDataEnabled();
      z.data?.set('spawnName', spawnName);

      // Simple visual
      const lamp = this.add.circle(z.x, z.y - 10, 5, 0xf2f2ff, 0.9);
      lamp.setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: lamp, alpha: 0.35, yoyo: true, duration: 900, repeat: -1 });
      z.data?.set('visual', lamp);

      this.physics.add.overlap(this.player.sprite, z, () => {
        if (this.transitioning) return;
        const spawn = String(z.data?.get('spawnName') ?? 'start');
        this.save.checkpoint = { roomKey, spawnName: spawn };
        this.player.hp = this.player.maxHp;
        saveGame(this.save);
        this.cameras.main.shake(70, 0.004);
      });

      return z;
    });
  }

  private createCoins(map: Phaser.Tilemaps.Tilemap): void {
    const layer = map.getObjectLayer('Coins');
    if (!layer) return;

    this.coinZones = layer.objects.map((o) => {
      const z = this.add.zone((o.x ?? 0), (o.y ?? 0), 14, 14);
      this.physics.add.existing(z, true);

      const coin = this.add.circle(z.x, z.y, 4, 0xf2d36b, 1);
      coin.setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: coin, y: coin.y - 4, yoyo: true, duration: 650, repeat: -1, ease: 'Sine.InOut' });
      z.data?.set('visual', coin);

      this.physics.add.overlap(this.player.sprite, z, () => {
        z.destroy();
        coin.destroy();
        this.save.currency += 1;
        saveGame(this.save);
        this.emitDust(coin.x, coin.y, 6);
      });

      return z;
    });
  }

  private createAbilityPickup(map: Phaser.Tilemaps.Tilemap): void {
    const layer = map.getObjectLayer('Pickups');
    if (!layer) return;
    const obj = layer.objects.find((o) => o.name === 'threadDash');
    if (!obj) return;
    if (this.save.abilities.threadDash) return;

    const z = this.add.zone(obj.x ?? 0, obj.y ?? 0, 18, 26);
    this.physics.add.existing(z, true);
    this.abilityZone = z;

    const gem = this.add.star(z.x, z.y - 6, 5, 2, 6, 0x9bd3ff, 1);
    gem.setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: gem, angle: 360, duration: 2200, repeat: -1 });
    z.setDataEnabled();
    z.data?.set('visual', gem);

    this.physics.add.overlap(this.player.sprite, z, () => {
      this.save.abilities.threadDash = true;
      saveGame(this.save);
      this.player.setThreadDashUnlocked(true);
      z.destroy();
      gem.destroy();
      this.cameras.main.flash(200, 155, 211, 255);
      this.cameras.main.shake(140, 0.01);
      this.emitDust(this.player.sprite.x, this.player.sprite.y, 18);
    });
  }

  private handleDoorInteraction(input: ReturnType<InputManager['read']>): void {
    if (!this.doorZones || this.transitioning) {
      this.doorHintText?.setVisible(false);
      return;
    }

    let activeDoor: Phaser.GameObjects.Zone | undefined;
    for (const z of this.doorZones) {
      const body = z.body as Phaser.Physics.Arcade.StaticBody;
      const doorRect = new Phaser.Geom.Rectangle(body.x, body.y, body.width, body.height);
      if (Phaser.Geom.Intersects.RectangleToRectangle(this.player.sprite.getBounds(), doorRect)) {
        activeDoor = z;
        break;
      }
    }

    for (const z of this.doorZones) {
      const vis = z.data?.get('visual') as Phaser.GameObjects.Graphics | undefined;
      if (!vis) continue;
      vis.setAlpha(z === activeDoor ? 1 : 0.55);
    }

    if (!activeDoor) {
      this.doorHintText?.setVisible(false);
      return;
    }

    const requires = String(activeDoor.data?.get('requires') ?? '');
    const locked = requires === 'threadDash' && !this.save.abilities.threadDash;
    this.doorHintText?.setText(locked ? 'Locked: need Thread Dash' : '↑ Enter');
    this.doorHintText?.setVisible(true);

    if (!locked && input.up.justDown) {
      const targetRoom = String(activeDoor.data?.get('targetRoom') ?? 'hub');
      const targetSpawn = String(activeDoor.data?.get('targetSpawn') ?? 'start');
      this.loadRoom(targetRoom, targetSpawn, true);
    }
  }

  private handleHazards(): void {
    if (!this.hazards) return;
    if (this.player.isInvulnerable) return;
    const tile = this.hazards.getTileAtWorldXY(this.player.sprite.x, this.player.sprite.y + 10, true);
    if (!tile) return;
    if (tile.index !== 2) return; // gid 2

    this.player.damage(this.player.sprite.x - 10);
    this.emitDust(this.player.sprite.x, this.player.sprite.y, 14);
    this.cameras.main.shake(Tuning.camera.shakeMs, Tuning.camera.shakeIntensity);
    if (this.player.hp <= 0) {
      this.player.hp = this.player.maxHp;
      saveGame(this.save);
      this.loadRoom(this.save.checkpoint.roomKey, this.save.checkpoint.spawnName, true);
    }
  }
}
