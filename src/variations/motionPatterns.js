/**
 * Motion Patterns
 * Each pattern defines a unique automatic animation behavior
 */

import { pingpong } from '../utils/pingpong.js';

/**
 * Base class for motion patterns
 */
class MotionPattern {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.radians = Math.random() * Math.PI * 2;
    this.velocity = 0.02;
  }

  update(time, aspect, mouseDiff) {
    // Override in subclasses
    return { x: 0, y: 0, forceX: 0, forceY: 0 };
  }
}

/**
 * Circular motion (original OPPO-like)
 */
export class CircularMotion extends MotionPattern {
  update(time, aspect, mouseDiff) {
    this.radians += this.velocity;
    const offset = pingpong(time * 0.01, 0.03);
    this.x = Math.cos(this.radians) * (0.1 - offset);
    this.y = Math.sin(this.radians) * (0.1 - offset);

    return {
      x: this.x,
      y: this.y * aspect,
      forceX: this.x * 0.5,
      forceY: this.y * 0.5
    };
  }
}

/**
 * Figure-8 / Lemniscate motion
 */
export class Figure8Motion extends MotionPattern {
  update(time, aspect, mouseDiff) {
    this.radians += this.velocity;
    this.x = Math.sin(this.radians) * 0.18;
    this.y = Math.sin(this.radians * 2) * 0.09;

    return {
      x: this.x,
      y: this.y * aspect,
      forceX: Math.cos(this.radians) * 0.35,
      forceY: Math.cos(this.radians * 2) * 0.25
    };
  }
}

/**
 * Lissajous curve motion
 */
export class LissajousMotion extends MotionPattern {
  constructor() {
    super();
    this.freqX = 3;
    this.freqY = 2;
  }

  update(time, aspect, mouseDiff) {
    this.radians += this.velocity;
    this.x = Math.sin(this.radians * this.freqX) * 0.14;
    this.y = Math.sin(this.radians * this.freqY) * 0.14;

    return {
      x: this.x,
      y: this.y * aspect,
      forceX: Math.cos(this.radians * this.freqX) * 0.3,
      forceY: Math.cos(this.radians * this.freqY) * 0.3
    };
  }
}

/**
 * Spiral motion (expanding/contracting)
 */
export class SpiralMotion extends MotionPattern {
  update(time, aspect, mouseDiff) {
    this.radians += this.velocity * 1.5;
    const expand = (Math.sin(time * 0.4) + 1) * 0.08 + 0.04;
    this.x = Math.cos(this.radians) * expand;
    this.y = Math.sin(this.radians) * expand;

    return {
      x: this.x,
      y: this.y * aspect,
      forceX: -Math.sin(this.radians) * 0.45,
      forceY: Math.cos(this.radians) * 0.45
    };
  }
}

/**
 * Pendulum swing motion
 */
export class PendulumMotion extends MotionPattern {
  update(time, aspect, mouseDiff) {
    this.radians += this.velocity;
    const swing = Math.sin(this.radians) * 0.22;
    this.x = swing;
    this.y = -Math.abs(Math.cos(this.radians)) * 0.08 + 0.04;

    return {
      x: this.x,
      y: this.y * aspect,
      forceX: Math.cos(this.radians) * 0.5,
      forceY: Math.sin(this.radians) * 0.15
    };
  }
}

/**
 * Breathing/Pulsing motion (radial expansion)
 */
export class BreathingMotion extends MotionPattern {
  update(time, aspect, mouseDiff) {
    this.radians += this.velocity * 0.5;
    const breath = (Math.sin(this.radians) + 1) * 0.5;
    const angle = time * 0.3;
    const size = 0.03 + breath * 0.1;

    this.x = Math.cos(angle) * size;
    this.y = Math.sin(angle) * size;

    const force = breath * 0.6;
    return {
      x: this.x,
      y: this.y * aspect,
      forceX: this.x * force * 8,
      forceY: this.y * force * 8
    };
  }
}

/**
 * Wandering motion (smooth random movement)
 */
export class WanderingMotion extends MotionPattern {
  constructor() {
    super();
    this.targetX = 0;
    this.targetY = 0;
    this.currentX = 0;
    this.currentY = 0;
    this.timer = 0;
    this.changeInterval = 2.5;
  }

  update(time, aspect, mouseDiff) {
    this.timer += 0.016;

    if (this.timer > this.changeInterval) {
      this.timer = 0;
      this.targetX = (Math.random() - 0.5) * 0.28;
      this.targetY = (Math.random() - 0.5) * 0.28;
      this.changeInterval = 1.5 + Math.random() * 2;
    }

    this.currentX += (this.targetX - this.currentX) * 0.015;
    this.currentY += (this.targetY - this.currentY) * 0.015;

    const forceX = (this.targetX - this.currentX) * 2.5;
    const forceY = (this.targetY - this.currentY) * 2.5;

    return {
      x: this.currentX,
      y: this.currentY * aspect,
      forceX,
      forceY
    };
  }
}

/**
 * Wave motion (horizontal wave pattern)
 */
export class WaveMotion extends MotionPattern {
  update(time, aspect, mouseDiff) {
    this.radians += this.velocity;
    this.x = Math.sin(this.radians) * 0.2;
    this.y = Math.sin(this.radians * 3) * 0.05;

    return {
      x: this.x,
      y: this.y * aspect,
      forceX: Math.cos(this.radians) * 0.4,
      forceY: Math.cos(this.radians * 3) * 0.15
    };
  }
}

/**
 * Orbit motion (elliptical orbit)
 */
export class OrbitMotion extends MotionPattern {
  constructor() {
    super();
    this.radiusX = 0.15;
    this.radiusY = 0.08;
  }

  update(time, aspect, mouseDiff) {
    this.radians += this.velocity;
    this.x = Math.cos(this.radians) * this.radiusX;
    this.y = Math.sin(this.radians) * this.radiusY;

    return {
      x: this.x,
      y: this.y * aspect,
      forceX: -Math.sin(this.radians) * 0.4,
      forceY: Math.cos(this.radians) * 0.25
    };
  }
}

/**
 * Heartbeat motion (rhythmic pulsing)
 */
export class HeartbeatMotion extends MotionPattern {
  update(time, aspect, mouseDiff) {
    this.radians += this.velocity * 2;
    const beat = Math.pow(Math.sin(this.radians), 20);
    const size = 0.04 + beat * 0.12;
    const angle = this.radians * 0.25;

    this.x = Math.cos(angle) * size;
    this.y = Math.sin(angle) * size;

    const force = beat * 0.9;
    return {
      x: this.x,
      y: this.y * aspect,
      forceX: this.x * force * 12,
      forceY: this.y * force * 12
    };
  }
}

// Export all patterns as a map
export const MotionPatterns = {
  circular: CircularMotion,
  figure8: Figure8Motion,
  lissajous: LissajousMotion,
  spiral: SpiralMotion,
  pendulum: PendulumMotion,
  breathing: BreathingMotion,
  wandering: WanderingMotion,
  wave: WaveMotion,
  orbit: OrbitMotion,
  heartbeat: HeartbeatMotion
};

export default MotionPatterns;
