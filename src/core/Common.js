/**
 * Common - Renderer & Shared State
 * Manages Three.js renderer and shared application state
 */
export class Common {
  constructor(params) {
    this.props = params;
    const rect = this.props.wrapper.getBoundingClientRect();
    this.left = rect.left;
    this.top = rect.top;
    this.width = rect.width;
    this.height = rect.height;
    this.aspect = this.width / this.height;
    this.time = 0;
    this.delta = 0;
    this.init();
  }

  init() {
    this.pixelRatio = window.devicePixelRatio;

    this.renderer = new THREE.WebGLRenderer({
      powerPreference: 'high-performance',
      antialias: false,
      stencil: false,
      depth: false
    });

    this.renderer.autoClear = false;
    this.renderer.setSize(this.width, this.height);
    this.renderer.setClearColor(0x000000);
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));

    this.updateViewport();

    this.clock = new THREE.Clock();
    this.clock.start();
  }

  resize() {
    const rect = this.props.wrapper.getBoundingClientRect();
    this.left = rect.left;
    this.top = rect.top;
    this.width = rect.width;
    this.height = rect.height;
    this.aspect = this.width / this.height;

    if (this.renderer) {
      this.renderer.setSize(this.width, this.height);
      this.updateViewport();
    }
  }

  updateViewport() {
    this.offWidth = this.width * 0.06;
    this.offHeight = this.height * 0.06;
    this.renderer.setViewport(
      -this.offWidth,
      -this.offHeight,
      this.width + 2 * this.offWidth,
      this.height + 2 * this.offHeight
    );
  }

  update() {
    this.delta = this.clock.getDelta();
    this.time += this.delta;
    const rect = this.props.wrapper.getBoundingClientRect();
    this.left = rect.left;
    this.top = rect.top;
  }
}
