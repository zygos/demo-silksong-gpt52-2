import Phaser from 'phaser';
import { Tuning } from '../../tuning';
import { EnemyBase } from './EnemyBase';

function ensureMeleeTexture(scene: Phaser.Scene): void {
  const key = 'enemy_melee_rect';
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  g.fillStyle(0x9bd3ff, 1);
  g.fillRoundedRect(0, 0, Tuning.enemy.melee.width, Tuning.enemy.melee.height, 4);
  g.generateTexture(key, Tuning.enemy.melee.width, Tuning.enemy.melee.height);
  g.destroy();
}

export class MeleeEnemy extends EnemyBase {
  private readonly homeX: number;
  private facing: -1 | 1 = 1;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    onKilled: (x: number, y: number) => void,
  ) {
    ensureMeleeTexture(scene);
    super(
      scene,
      x,
      y,
      'melee',
      'enemy_melee_rect',
      Tuning.enemy.melee.width,
      Tuning.enemy.melee.height,
      Tuning.enemy.melee.hp,
      onKilled,
    );

    this.homeX = x;
    this.sprite.setDragX(1400);
    this.sprite.setMaxVelocity(Tuning.enemy.melee.maxSpeed, 900);
  }

  update(dtMs: number, player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody): void {
    if (this.isDead) return;

    const dx = player.x - this.sprite.x;
    const adx = Math.abs(dx);

    // Simple aggro: chase if near, otherwise patrol around home.
    const wantsChase = adx <= Tuning.enemy.melee.aggroRangePx;

    let targetVx = 0;
    if (wantsChase) {
      const dir = dx < 0 ? -1 : 1;
      this.facing = dir as -1 | 1;
      targetVx = dir * Tuning.enemy.melee.maxSpeed;
    } else {
      const off = this.sprite.x - this.homeX;
      if (Math.abs(off) > Tuning.enemy.melee.patrolRangePx) {
        this.facing = off > 0 ? -1 : 1;
      }
      targetVx = this.facing * (Tuning.enemy.melee.maxSpeed * 0.55);
    }

    const vx = this.sprite.body.velocity.x;
    const lerp = (Tuning.enemy.melee.accel * dtMs) / 1000 / Math.max(1, Tuning.enemy.melee.maxSpeed);
    const next = Phaser.Math.Linear(vx, targetVx, Phaser.Math.Clamp(lerp, 0, 1));
    this.sprite.setVelocityX(next);
  }
}
