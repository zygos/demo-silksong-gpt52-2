import Phaser from 'phaser';
import { Tuning } from '../../tuning';

export type EnemyKind = 'melee' | 'ranged';

export abstract class EnemyBase {
  readonly kind: EnemyKind;
  readonly sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;

  hp: number;
  readonly maxHp: number;

  private hurtUntil = -9999;
  private dead = false;

  protected readonly timers = {
    nextAttackAt: 0,
  };

  constructor(
    protected scene: Phaser.Scene,
    x: number,
    y: number,
    kind: EnemyKind,
    textureKey: string,
    width: number,
    height: number,
    maxHp: number,
    private onKilled: (x: number, y: number) => void,
  ) {
    this.kind = kind;
    this.maxHp = maxHp;
    this.hp = maxHp;

    this.sprite = scene.physics.add.sprite(x, y, textureKey);
    this.sprite.setOrigin(0.5, 0.5);
    this.sprite.setSize(width, height);
    this.sprite.setCollideWorldBounds(true);

    this.sprite.setDataEnabled();
    this.sprite.data?.set('enemy', this);
  }

  abstract update(dtMs: number, player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody): void;

  get isDead(): boolean {
    return this.dead;
  }

  get isHurt(): boolean {
    return this.scene.time.now < this.hurtUntil;
  }

  takeHit(fromX: number, damage = 1): void {
    if (this.dead) return;
    if (this.isHurt) return;

    this.hp = Math.max(0, this.hp - damage);
    this.hurtUntil = this.scene.time.now + Tuning.enemy.combat.hurtIFrameMs;

    // Flash
    this.sprite.setTint(0xffffff);
    this.scene.time.delayedCall(Tuning.enemy.combat.flashMs, () => {
      if (!this.sprite.active) return;
      this.sprite.clearTint();
    });

    // Knockback
    const dir = this.sprite.x < fromX ? -1 : 1;
    this.sprite.setVelocityX(dir * Tuning.enemy.combat.knockbackX);
    this.sprite.setVelocityY(-Tuning.enemy.combat.knockbackY);

    if (this.hp <= 0) {
      this.kill();
    }
  }

  protected canAttack(now: number): boolean {
    return now >= this.timers.nextAttackAt;
  }

  protected setAttackCooldown(now: number, cooldownMs: number): void {
    this.timers.nextAttackAt = now + cooldownMs;
  }

  private kill(): void {
    if (this.dead) return;
    this.dead = true;

    const x = this.sprite.x;
    const y = this.sprite.y;

    this.sprite.disableBody(true, true);
    this.sprite.destroy();

    this.onKilled(x, y);
  }
}
