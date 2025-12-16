import Phaser from 'phaser';
import type { HUDData } from './GameScene';

export class UIScene extends Phaser.Scene {
  private hpText!: Phaser.GameObjects.Text;
  private dashBarBg!: Phaser.GameObjects.Rectangle;
  private dashBar!: Phaser.GameObjects.Rectangle;
  private currencyText!: Phaser.GameObjects.Text;
  private roomText!: Phaser.GameObjects.Text;
  private abilityText!: Phaser.GameObjects.Text;

  private pausedOverlay!: Phaser.GameObjects.Rectangle;
  private pausedText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'UI' });
  }

  create(): void {
    const w = this.scale.width;

    const style: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
      fontSize: '14px',
      color: '#f2f2ff',
    };

    this.hpText = this.add.text(14, 12, 'HP', style).setScrollFactor(0);

    this.roomText = this.add.text(w / 2, 12, '', style).setOrigin(0.5, 0).setScrollFactor(0).setAlpha(0.75);

    this.dashBarBg = this.add.rectangle(14, 38, 120, 8, 0x1b1b22, 1).setOrigin(0, 0.5).setScrollFactor(0);
    this.dashBar = this.add.rectangle(14, 38, 120, 8, 0x2a6a9a, 1).setOrigin(0, 0.5).setScrollFactor(0);

    this.abilityText = this.add
      .text(14, 52, 'Thread Dash: locked', style)
      .setScrollFactor(0)
      .setAlpha(0.85);

    this.currencyText = this.add.text(w - 14, 12, '¤ 0', style).setOrigin(1, 0).setScrollFactor(0);

    this.pausedOverlay = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0x000000, 0.55)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setVisible(false);

    this.pausedText = this.add
      .text(this.scale.width / 2, this.scale.height / 2, 'Paused\nESC to resume', {
        ...style,
        fontSize: '20px',
        align: 'center',
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setVisible(false);

    const esc = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    esc?.on('down', () => {
      const isPaused = this.scene.isPaused('Game');
      if (isPaused) {
        this.scene.resume('Game');
        this.pausedOverlay.setVisible(false);
        this.pausedText.setVisible(false);
      } else {
        this.scene.pause('Game');
        this.pausedOverlay.setVisible(true);
        this.pausedText.setVisible(true);
      }
    });

    this.scale.on('resize', () => {
      this.pausedOverlay.setSize(this.scale.width, this.scale.height);
      this.pausedText.setPosition(this.scale.width / 2, this.scale.height / 2);
      this.currencyText.setPosition(this.scale.width - 14, 12);
      this.roomText.setPosition(this.scale.width / 2, 12);
    });
  }

  update(): void {
    const game = this.scene.get('Game') as unknown as { getHUDData: () => HUDData };
    if (!game?.getHUDData) return;

    const hud = game.getHUDData();
    this.hpText.setText(`HP ${hud.hp}/${hud.maxHp}`);
    this.currencyText.setText(`¤ ${hud.currency}`);
    this.roomText.setText(hud.roomKey.replaceAll('_', ' '));

    this.abilityText.setText(`Thread Dash: ${hud.dashUnlocked ? 'unlocked' : 'locked'}`);
    this.abilityText.setColor(hud.dashUnlocked ? '#9bd3ff' : '#f2f2ff');

    const barWidth = 120;
    this.dashBar.fillColor = hud.dashUnlocked ? 0x9bd3ff : 0x2a6a9a;
    const t = hud.dashCooldownMs <= 0 ? 0 : hud.dashCooldownRemainingMs / hud.dashCooldownMs;
    const readyWidth = barWidth * (1 - Phaser.Math.Clamp(t, 0, 1));
    this.dashBar.width = Math.max(0, readyWidth);
  }
}
