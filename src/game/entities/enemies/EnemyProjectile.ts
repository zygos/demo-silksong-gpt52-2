import Phaser from 'phaser';

function ensureProjectileTexture(scene: Phaser.Scene): void {
  const key = 'enemy_projectile';
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  g.fillStyle(0xb43b45, 1);
  g.fillCircle(4, 4, 4);
  g.generateTexture(key, 8, 8);
  g.destroy();
}

export class EnemyProjectile {
  readonly sprite: Phaser.Types.Physics.Arcade.ImageWithDynamicBody;
  private expireAt = 0;

  constructor(private scene: Phaser.Scene) {
    ensureProjectileTexture(scene);
    this.sprite = scene.physics.add.image(-9999, -9999, 'enemy_projectile');
    this.sprite.setCircle(4);
    this.sprite.setActive(false);
    this.sprite.setVisible(false);
    this.sprite.setDepth(905);
  }

  fire(x: number, y: number, vx: number, vy: number, lifespanMs: number): void {
    this.sprite.enableBody(true, x, y, true, true);
    this.sprite.setVelocity(vx, vy);
    this.sprite.setActive(true);
    this.sprite.setVisible(true);
    this.expireAt = this.scene.time.now + lifespanMs;
  }

  update(): void {
    if (!this.sprite.active) return;
    if (this.scene.time.now >= this.expireAt) {
      this.despawn();
    }
  }

  despawn(): void {
    this.sprite.disableBody(true, true);
    this.sprite.setActive(false);
    this.sprite.setVisible(false);
  }
}
