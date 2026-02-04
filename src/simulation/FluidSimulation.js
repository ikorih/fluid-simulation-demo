import { FluidConfig } from '../config.js';
import { AdvectionPass } from './AdvectionPass.js';
import { ExternalForcePass } from './ExternalForcePass.js';
import { CircularMotionPass } from './CircularMotionPass.js';
import { DivergencePass } from './DivergencePass.js';
import { PoissonPass } from './PoissonPass.js';
import { PressurePass } from './PressurePass.js';

/**
 * Fluid Simulation
 * Coordinates all simulation passes for Navier-Stokes fluid dynamics
 */
export class FluidSimulation {
  constructor(params) {
    this.props = params;
    this.fbos = {
      vel_0: null,
      vel_1: null,
      div: null,
      pressure_0: null,
      pressure_1: null
    };
    this.fboSize = new THREE.Vector2();
    this.cellScale = new THREE.Vector2();
    this.boundarySpace = new THREE.Vector2();
    this.init();
  }

  init() {
    this.calcSize();
    this.createAllFBO();
    this.createShaderPass();
  }

  calcSize() {
    const width = Math.round(FluidConfig.resolution * this.props.common.width);
    const height = Math.round(FluidConfig.resolution * this.props.common.height);
    const px = 1 / width;
    const py = 1 / height;
    this.cellScale.set(px, py);
    this.fboSize.set(width, height);
  }

  createAllFBO() {
    const isIOS = /(iPad|iPhone|iPod)/g.test(navigator.userAgent);
    const type = isIOS ? THREE.HalfFloatType : THREE.FloatType;

    for (let key in this.fbos) {
      this.fbos[key] = new THREE.WebGLRenderTarget(
        this.fboSize.x,
        this.fboSize.y,
        { type: type }
      );
    }
  }

  createShaderPass() {
    this.advection = new AdvectionPass({
      common: this.props.common,
      cellScale: this.cellScale,
      fboSize: this.fboSize,
      dt: FluidConfig.dt,
      src: this.fbos.vel_0,
      dst: this.fbos.vel_1
    });

    this.circularMotion = new CircularMotionPass({
      mouse: this.props.mouse,
      common: this.props.common,
      cellScale: this.cellScale,
      cursor_size: FluidConfig.cursor_size,
      dst: this.fbos.vel_1
    });

    if (this.props.allowCursor) {
      this.externalForce = new ExternalForcePass({
        mouse: this.props.mouse,
        common: this.props.common,
        cellScale: this.cellScale,
        cursor_size: FluidConfig.cursor_size,
        dst: this.fbos.vel_1
      });
    }

    this.divergence = new DivergencePass({
      common: this.props.common,
      cellScale: this.cellScale,
      boundarySpace: this.boundarySpace,
      dt: FluidConfig.dt,
      src: this.fbos.vel_1,
      dst: this.fbos.div
    });

    this.poisson = new PoissonPass({
      common: this.props.common,
      cellScale: this.cellScale,
      boundarySpace: this.boundarySpace,
      src: this.fbos.div,
      dst: this.fbos.pressure_1,
      dst_: this.fbos.pressure_0
    });

    this.pressure = new PressurePass({
      common: this.props.common,
      cellScale: this.cellScale,
      boundarySpace: this.boundarySpace,
      src_p: this.fbos.pressure_0,
      src_v: this.fbos.vel_1,
      dst: this.fbos.vel_0,
      dt: FluidConfig.dt
    });
  }

  resize() {
    this.calcSize();
    for (let key in this.fbos) {
      this.fbos[key].setSize(this.fboSize.x, this.fboSize.y);
    }
  }

  update() {
    if (FluidConfig.isBounce) {
      this.boundarySpace.set(0, 0);
    } else {
      this.boundarySpace.copy(this.cellScale);
    }

    // Update simulation passes
    this.advection.update(FluidConfig);

    if (this.props.allowCursor) {
      this.externalForce.update({
        cursor_size: FluidConfig.cursor_size,
        mouse_force: FluidConfig.mouse_force,
        cellScale: this.cellScale
      });
    }

    this.circularMotion.update({
      cursor_size: FluidConfig.cursor_size,
      mouse_force: FluidConfig.mouse_force,
      cellScale: this.cellScale
    });

    let vel = this.fbos.vel_1;
    this.divergence.update({ vel: vel });

    const pressure = this.poisson.update({
      iterations: FluidConfig.iterations_poisson
    });

    this.pressure.update({ vel: vel, pressure: pressure });
  }
}
