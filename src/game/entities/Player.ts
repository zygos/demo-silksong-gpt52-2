import Phaser from 'phaser';
import { Tuning } from '../tuning';
import type { GameInput } from '../systems/Input';

type Timers = {
  lastOnGroundAt: number;
  lastJumpPressedAt: number;
  dashUntil: number;
  dashCooldownUntil: number;
  lastAttackAt: number;
  iFrameUntil: number;
};

export class Player {
  readonly sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;

  readonly maxHp = 5;
  hp = 5;

  private hasThreadDash = false;

  private facing: -1 | 1 = 1;
  private timers: Timers;

  private wantsJumpCut = false;
  private wasOnGround = false;

  private attackHitbox?: Phaser.GameObjects.Rectangle;
  private collider?: Phaser.Physics.Arcade.Collider;

  constructor(private scene: Phaser.Scene, x: number, y: number) {
    const g = scene.add.graphics();
    g.fillStyle(0xf2f2ff, 1);
    g.fillRoundedRect(0, 0, Tuning.player.width, Tuning.player.height, 4);
    g.generateTexture('player_rect', Tuning.player.width, Tuning.player.height);
    g.destroy();

    this.sprite = scene.physics.add.sprite(x, y, 'player_rect');
    this.sprite.setOrigin(0.5, 0.5);
    this.sprite.setSize(Tuning.player.width, Tuning.player.height);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setMaxVelocity(Tuning.player.run.maxSpeed, Tuning.player.fall.maxFallSpeed);

    const now = scene.time.now;
    this.timers = {
      lastOnGroundAt: now,
      lastJumpPressedAt: -9999,
      dashUntil: -9999,
      dashCooldownUntil: -9999,
      lastAttackAt: -9999,
      iFrameUntil: -9999,
    };
  }

  setThreadDashUnlocked(unlocked: boolean): void {
    this.hasThreadDash = unlocked;
  }

  get dashCooldownRemainingMs(): number {
    return Math.max(0, this.timers.dashCooldownUntil - this.scene.time.now);
  }

  get dashCooldownMs(): number {
    return Tuning.player.dash.cooldownMs;
  }

  setColliders(layer: Phaser.Tilemaps.TilemapLayer): void {
    this.collider?.destroy();
    this.collider = this.scene.physics.add.collider(this.sprite, layer);
  }

  getAttackHitbox(): Phaser.GameObjects.Rectangle | undefined {
    return this.attackHitbox;
  }

  get isInvulnerable(): boolean {
    return this.scene.time.now < this.timers.iFrameUntil;
  }

  get isDashing(): boolean {
    return this.scene.time.now < this.timers.dashUntil;
  }

  update(
    input: GameInput,
    dtMs: number,
  ): {
    landed: boolean;
    dashed: boolean;
    dashBlocked: boolean;
    attacked: boolean;
  } {
    const now = this.scene.time.now;

    const onGround = this.sprite.body.blocked.down;
    if (onGround) this.timers.lastOnGroundAt = now;

    const landed = onGround && !this.wasOnGround;

    if (onGround && !this.wasOnGround) {
      const p = this.scene.add.particles(this.sprite.x, this.sprite.y + 10, 'puff', {
        speedX: { min: -80, max: 80 },
        speedY: { min: -30, max: 10 },
        lifespan: 220,
        quantity: 8,
        scale: { start: 1.1, end: 0 },
        alpha: { start: 0.18, end: 0 },
      });
      p.explode(10, this.sprite.x, this.sprite.y + 10);
      p.destroy();
    }

    if (input.left.isDown) this.facing = -1;
    if (input.right.isDown) this.facing = 1;

    // Jump buffering
    if (input.jump.justDown) this.timers.lastJumpPressedAt = now;

    const canUseCoyote = now - this.timers.lastOnGroundAt <= Tuning.player.jump.coyoteMs;
    const hasBufferedJump = now - this.timers.lastJumpPressedAt <= Tuning.player.jump.bufferMs;

    const isDashing = now < this.timers.dashUntil;
    let dashed = false;
    let dashBlocked = false;
    if (!isDashing) {
      this.sprite.body.allowGravity = true;

      // Horizontal movement (accel/decel)
      const wantsLeft = input.left.isDown;
      const wantsRight = input.right.isDown;
      const axis = (wantsRight ? 1 : 0) - (wantsLeft ? 1 : 0);

      const accel = onGround ? Tuning.player.run.accelGround : Tuning.player.run.accelAir;
      const decel = onGround ? Tuning.player.run.decelGround : Tuning.player.run.decelAir;

      const targetVx = axis * Tuning.player.run.maxSpeed;
      const vx = this.sprite.body.velocity.x;

      if (axis !== 0) {
        const next = Phaser.Math.Linear(vx, targetVx, (accel * dtMs) / 1000 / Tuning.player.run.maxSpeed);
        this.sprite.setVelocityX(next);
      } else {
        const next = Phaser.Math.Linear(vx, 0, (decel * dtMs) / 1000 / Tuning.player.run.maxSpeed);
        this.sprite.setVelocityX(next);
      }

      // Wall slide
      const touchingWallLeft = this.sprite.body.blocked.left;
      const touchingWallRight = this.sprite.body.blocked.right;
      const touchingWall = (touchingWallLeft && axis < 0) || (touchingWallRight && axis > 0);

      if (!onGround && touchingWall && this.sprite.body.velocity.y > Tuning.player.fall.wallSlideSpeed) {
        this.sprite.setVelocityY(Tuning.player.fall.wallSlideSpeed);
      }

      // Jump execution (ground/coyote/wall)
      const wantsJumpNow = hasBufferedJump && (onGround || canUseCoyote || touchingWall);
      if (wantsJumpNow) {
        this.timers.lastJumpPressedAt = -9999;

        if (!onGround && touchingWall) {
          // Wall jump
          const dir = touchingWallLeft ? 1 : -1;
          this.facing = dir as -1 | 1;
          this.sprite.setVelocityX(dir * (Tuning.player.run.maxSpeed * 0.75));
        }

        this.sprite.setVelocityY(-Tuning.player.jump.velocity);
        this.wantsJumpCut = true;
      }

      // Variable jump cut
      if (input.jump.justUp && this.wantsJumpCut && this.sprite.body.velocity.y < 0) {
        this.sprite.setVelocityY(this.sprite.body.velocity.y * Tuning.player.jump.cutMultiplier);
        this.wantsJumpCut = false;
      }

      // Dash
      if (input.dash.justDown) {
        if (now >= this.timers.dashCooldownUntil) {
          this.startDash(now, input);
          dashed = true;
        } else {
          dashBlocked = true;
        }
      }
    } else {
      // During dash we keep X velocity locked.
      this.sprite.setVelocityY(0);
    }

    // Combat stub: short-lived hitbox (no enemies wired yet)
    let attacked = false;
    if (input.attack.justDown && now - this.timers.lastAttackAt >= Tuning.player.combat.attackCooldownMs) {
      this.timers.lastAttackAt = now;
      this.spawnAttackHitbox();
      attacked = true;
    }

    // Simple facing tint feedback for i-frames
    if (this.isInvulnerable) {
      this.sprite.setAlpha(0.55);
    } else {
      this.sprite.setAlpha(1);
    }

    this.wasOnGround = onGround;

    return { landed, dashed, dashBlocked, attacked };
  }

  damage(fromX: number): void {
    const now = this.scene.time.now;
    if (now < this.timers.iFrameUntil) return;

    this.hp = Math.max(0, this.hp - 1);

    this.timers.iFrameUntil = now + Tuning.player.combat.iFrameMs;

    const dir = this.sprite.x < fromX ? -1 : 1;
    this.sprite.setVelocityX(dir * Tuning.player.combat.knockbackX);
    this.sprite.setVelocityY(-Tuning.player.combat.knockbackY);
  }

  private startDash(now: number, input: GameInput): void {
    this.timers.dashUntil = now + Tuning.player.dash.durationMs;
    this.timers.dashCooldownUntil = now + Tuning.player.dash.cooldownMs;

    this.sprite.body.allowGravity = false;

    // Base dash: horizontal.
    // Thread Dash upgrade: allow slight vertical steering + longer travel.
    let vx: number = this.facing;
    let vy: number = 0;

    if (this.hasThreadDash) {
      const up = input.up.isDown;
      const down = input.down.isDown;
      const left = input.left.isDown;
      const right = input.right.isDown;
      const ax = (right ? 1 : 0) - (left ? 1 : 0);
      const ay = (down ? 1 : 0) - (up ? 1 : 0);

      if (ax !== 0) {
        this.facing = (ax < 0 ? -1 : 1) as -1 | 1;
        vx = ax;
      }
      if (ay !== 0) vy = ay;

      // Bias toward horizontal so it still feels like Silksong/HK.
      vy *= 0.55;
    }

    const len = Math.hypot(vx, vy) || 1;
    vx /= len;
    vy /= len;

    const speed = this.hasThreadDash ? Math.round(Tuning.player.dash.speed * 1.12) : Tuning.player.dash.speed;
    const dur = this.hasThreadDash ? Math.round(Tuning.player.dash.durationMs * 1.12) : Tuning.player.dash.durationMs;
    this.timers.dashUntil = now + dur;

    this.sprite.setVelocity(vx * speed, vy * speed);

    const p = this.scene.add.particles(this.sprite.x, this.sprite.y, 'puff', {
      speedX: { min: -30, max: 30 },
      speedY: { min: -10, max: 10 },
      lifespan: 220,
      quantity: 10,
      scale: { start: 1.2, end: 0 },
      alpha: { start: 0.22, end: 0 },
    });
    p.explode(10, this.sprite.x - this.facing * 10, this.sprite.y);
    p.destroy();
    this.scene.cameras.main.shake(60, 0.004);
  }

  private spawnAttackHitbox(): void {
    const hit = this.attackHitbox ?? this.scene.add.rectangle(0, 0, 10, 10, 0xffffff, 0);
    this.attackHitbox = hit;

    if (!hit.body) {
      this.scene.physics.add.existing(hit);
      const body = hit.body as unknown as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setImmovable(true);
      body.enable = false;
      hit.setVisible(false);
    }

    const hb = Tuning.player.combat.hitbox;
    hit.width = hb.width;
    hit.height = hb.height;
    hit.setPosition(
      this.sprite.x + this.facing * hb.offsetX,
      this.sprite.y + hb.offsetY,
    );

    const body = hit.body as unknown as Phaser.Physics.Arcade.Body;
    body.setSize(hb.width, hb.height);
    body.enable = true;

    // Debug visualization (kept off by default)
    // hit.setFillStyle(0xff0000, 0.2);

    this.scene.time.delayedCall(70, () => {
      hit.setPosition(-9999, -9999);
      if (hit.body) {
        (hit.body as Phaser.Physics.Arcade.Body).enable = false;
      }
    });
  }
}
