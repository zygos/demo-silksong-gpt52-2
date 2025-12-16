export const Tuning = {
  player: {
    width: 14,
    height: 22,

    run: {
      maxSpeed: 320,
      accelGround: 2600,
      accelAir: 1800,
      decelGround: 2800,
      decelAir: 1400,
    },

    jump: {
      velocity: 560,
      cutMultiplier: 0.55,
      coyoteMs: 90,
      bufferMs: 110,
    },

    fall: {
      maxFallSpeed: 980,
      wallSlideSpeed: 180,
    },

    dash: {
      speed: 720,
      durationMs: 120,
      cooldownMs: 350,
    },

    combat: {
      iFrameMs: 550,
      knockbackX: 260,
      knockbackY: 260,
      attackCooldownMs: 180,
      hitbox: {
        width: 26,
        height: 18,
        offsetX: 16,
        offsetY: 2,
      },
    },
  },

  camera: {
    lerpX: 0.12,
    lerpY: 0.12,
    deadzoneWidth: 140,
    deadzoneHeight: 90,
    shakeMs: 90,
    shakeIntensity: 0.006,
  },
} as const;
