import Phaser from 'phaser';
import { Tuning } from '../../tuning';
import { EnemyProjectile } from './EnemyProjectile';
import { EnemyBase } from './EnemyBase';

function ensureRangedTexture(scene: Phaser.Scene): void {
  const key = 'enemy_ranged_rect';
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  g.fillStyle(0xf2f2ff, 1);
  g.fillRoundedRect(0, 0, Tuning.enemy.ranged.width, Tuning.enemy.ranged.height, 4);
  g.generateTexture(key, Tuning.enemy.ranged.width, Tuning.enemy.ranged.height);
  g.destroy();
}

export class RangedEnemy extends EnemyBase {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    onKilled: (x: number, y: number) => void,
    private getProjectile: () => EnemyProjectile | null,
  ) {
    ensureRangedTexture(scene);
    super(
      scene,
      x,
      y,
      'ranged',
      'enemy_ranged_rect',
      Tuning.enemy.ranged.width,
      Tuning.enemy.ranged.height,
      Tuning.enemy.ranged.hp,
      onKilled,
    );

    this.sprite.setDragX(2200);
    this.sprite.setMaxVelocity(80, 900);
  }

  update(_dtMs: number, player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody): void {
    if (this.isDead) return;

    const now = this.scene.time.now;

    const dx = player.x - this.sprite.x;
    const dy = (player.y - 8) - this.sprite.y;
    const dist = Math.hypot(dx, dy);

    if (dist > Tuning.enemy.ranged.fireRangePx) return;
    if (!this.canAttack(now)) return;

    const proj = this.getProjectile();
    if (!proj) return;

    const len = dist || 1;
    const vx = (dx / len) * Tuning.enemy.ranged.projectileSpeed;
    const vy = (dy / len) * Tuning.enemy.ranged.projectileSpeed;

    proj.fire(this.sprite.x, this.sprite.y, vx, vy, Tuning.enemy.ranged.projectileLifespanMs);

    this.setAttackCooldown(now, Tuning.enemy.ranged.fireCooldownMs);
  }
}
