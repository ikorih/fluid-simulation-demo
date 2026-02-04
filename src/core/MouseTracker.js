/**
 * Mouse Tracker
 * Tracks mouse/touch position and calculates movement velocity
 */
export class MouseTracker {
  constructor(params) {
    this.props = params;
    this.mouseMoved = false;
    this.coords = new THREE.Vector2();
    this.coords_old = new THREE.Vector2();
    this.diff = new THREE.Vector2();
    this.timer = null;
    this.init();
  }

  init() {
    document.body.addEventListener('mousemove', this.onMouseMove.bind(this), false);
    document.body.addEventListener('touchstart', this.onTouchMove.bind(this), false);
    document.body.addEventListener('touchmove', this.onTouchMove.bind(this), false);
  }

  setCoords(x, y) {
    if (this.timer) clearTimeout(this.timer);
    this.coords.set(x, y);
    this.mouseMoved = true;
    this.timer = setTimeout(() => {
      this.mouseMoved = false;
    }, 100);
  }

  onTouchMove(e) {
    const touch = e.touches[0];
    this.onMove(touch.clientX, touch.clientY);
  }

  onMouseMove(e) {
    this.onMove(e.x, e.y);
  }

  onMove(x, y) {
    const normalizedX = ((x - this.props.common.left) / this.props.common.width) * 2 - 1;
    const normalizedY = -((y - this.props.common.top) / this.props.common.height) * 2 + 1;
    this.setCoords(normalizedX, normalizedY);
  }

  update() {
    this.diff.subVectors(this.coords, this.coords_old);
    this.coords_old.copy(this.coords);

    if (this.coords_old.x === 0 && this.coords_old.y === 0) {
      this.diff.set(0, 0);
    }
  }

  destroy() {
    document.body.removeEventListener('mousemove', this.onMouseMove.bind(this), false);
    document.body.removeEventListener('touchstart', this.onTouchMove.bind(this), false);
    document.body.removeEventListener('touchmove', this.onTouchMove.bind(this), false);
  }
}
