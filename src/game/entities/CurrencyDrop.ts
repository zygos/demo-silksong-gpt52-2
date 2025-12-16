import Phaser from 'phaser';

export class CurrencyDrop {
  readonly zone: Phaser.GameObjects.Zone;
  private readonly visual: Phaser.GameObjects.Arc;

  constructor(
    private scene: Phaser.Scene,
    x: number,
    y: number,
  ) {
    this.zone = scene.add.zone(x, y, 14, 14);
    this.zone.setDataEnabled();
    scene.physics.add.existing(this.zone, true);

    this.visual = scene.add.circle(x, y, 4, 0xf2d36b, 1);
    this.visual.setBlendMode(Phaser.BlendModes.ADD);
    this.visual.setDepth(910);

    scene.tweens.add({
      targets: this.visual,
      y: this.visual.y - 4,
      yoyo: true,
      duration: 650,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    // Keep a handle for bulk cleanup.
    this.zone.data?.set('visual', this.visual);
  }

  destroy(): void {
    this.visual.destroy();
    this.zone.destroy();
  }
}
