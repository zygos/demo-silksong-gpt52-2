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

  enemy: {
    combat: {
      hurtIFrameMs: 120,
      flashMs: 55,
      knockbackX: 160,
      knockbackY: 140,
      hitstopMs: 40,
    },

    melee: {
      width: 14,
      height: 18,
      hp: 2,
      maxSpeed: 140,
      accel: 900,
      aggroRangePx: 220,
      patrolRangePx: 90,
      contactDamageCooldownMs: 520,
    },

    ranged: {
      width: 14,
      height: 18,
      hp: 2,
      fireRangePx: 320,
      fireCooldownMs: 900,
      projectileSpeed: 360,
      projectileLifespanMs: 1600,
      contactDamageCooldownMs: 520,
    },

    loot: {
      minCoins: 1,
      maxCoins: 3,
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
