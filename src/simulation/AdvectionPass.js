import { SimulationPass } from './SimulationPass.js';
import { baseVertexShader, advectionFragmentShader } from '../shaders/index.js';

/**
 * Advection Pass
 * Moves velocity field using BFECC (Back and Forth Error Compensation and Correction)
 */
export class AdvectionPass extends SimulationPass {
  constructor(params) {
    super({
      common: params.common,
      material: {
        vertexShader: baseVertexShader,
        fragmentShader: advectionFragmentShader,
        uniforms: {
          boundarySpace: { value: params.cellScale },
          px: { value: params.cellScale },
          fboSize: { value: params.fboSize },
          velocity: { value: params.src.texture },
          dt: { value: params.dt },
          isBFECC: { value: true }
        }
      },
      output: params.dst
    });
    this.init();
  }

  init() {
    super.init();
    this.createBoundary();
  }

  createBoundary() {
    const geometry = new THREE.BufferGeometry();
    const vertices = new Float32Array([
      -1, -1, 0,  -1, 1, 0,
      -1, 1, 0,   1, 1, 0,
      1, 1, 0,    1, -1, 0,
      1, -1, 0,   -1, -1, 0
    ]);
    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));

    const material = new THREE.RawShaderMaterial({
      vertexShader: baseVertexShader,
      fragmentShader: advectionFragmentShader,
      uniforms: this.uniforms
    });

    this.line = new THREE.LineSegments(geometry, material);
    this.scene.add(this.line);
  }

  update(options) {
    this.uniforms.dt.value = options.dt;
    this.line.visible = options.isBounce;
    this.uniforms.isBFECC.value = options.BFECC;
    super.update();
  }
}
