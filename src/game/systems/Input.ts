import Phaser from 'phaser';

export type Digital = { isDown: boolean; justDown: boolean; justUp: boolean };

export type GameInput = {
  left: Digital;
  right: Digital;
  up: Digital;
  down: Digital;
  jump: Digital;
  dash: Digital;
  attack: Digital;
};

function keyState(key?: Phaser.Input.Keyboard.Key): Digital {
  return {
    isDown: !!key?.isDown,
    justDown: !!key && Phaser.Input.Keyboard.JustDown(key),
    justUp: !!key && Phaser.Input.Keyboard.JustUp(key),
  };
}

export class InputManager {
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private jumpKey: Phaser.Input.Keyboard.Key;
  private dashKey: Phaser.Input.Keyboard.Key;
  private attackKey: Phaser.Input.Keyboard.Key;

  constructor(scene: Phaser.Scene) {
    this.cursors = scene.input.keyboard!.createCursorKeys();
    this.jumpKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.dashKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.attackKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.J);
  }

  read(): GameInput {
    return {
      left: keyState(this.cursors.left),
      right: keyState(this.cursors.right),
      up: keyState(this.cursors.up),
      down: keyState(this.cursors.down),
      jump: keyState(this.jumpKey),
      dash: keyState(this.dashKey),
      attack: keyState(this.attackKey),
    };
  }
}
