import { FluidConfig } from './config.js';
import { Common } from './core/Common.js';
import { MouseTracker } from './core/MouseTracker.js';
import { Output } from './core/Output.js';

/**
 * Fluid Application
 * Main entry point for the fluid simulation
 */
export class FluidApp {
  constructor(params) {
    this.$wrapper = params.$wrapper;
    this.allowCursor = params.allowCursor ?? true;

    this.common = new Common({ wrapper: this.$wrapper });
    this.mouse = new MouseTracker({ common: this.common });

    this.init();
    this._resizeHandler = this.resize.bind(this);
    window.addEventListener('resize', this._resizeHandler);
  }

  /**
   * Get current configuration
   */
  get config() {
    return FluidConfig;
  }

  init() {
    this.$wrapper.appendChild(this.common.renderer.domElement);
    this.output = new Output({
      common: this.common,
      mouse: this.mouse,
      allowCursor: this.allowCursor
    });
  }

  resize() {
    const prevWidth = this.common.width;
    const prevHeight = this.common.height;
    this.common.resize();
    const dw = Math.abs(this.common.width - prevWidth);
    const dh = Math.abs(this.common.height - prevHeight);
    // Skip FBO recreation when only the iOS address bar changes height
    if (dw === 0 && dh <= 150) return;
    this.output.resize();
  }

  render() {
    this.mouse.update();
    this.common.update();
    this.output.update();
  }

  loop() {
    this.render();
    this._animationId = requestAnimationFrame(this.loop.bind(this));
  }

  /**
   * Start the animation loop
   */
  start() {
    this.loop();
    return this;
  }

  /**
   * Stop the animation loop
   */
  stop() {
    if (this._animationId) {
      cancelAnimationFrame(this._animationId);
      this._animationId = null;
    }
    return this;
  }

  /**
   * Destroy the application and clean up resources
   */
  destroy() {
    this.stop();
    window.removeEventListener('resize', this._resizeHandler);

    if (this.common.renderer) {
      this.common.renderer.dispose();
      this.$wrapper.removeChild(this.common.renderer.domElement);
    }
  }
}
