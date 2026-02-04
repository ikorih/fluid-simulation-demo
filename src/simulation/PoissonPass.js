import { SimulationPass } from './SimulationPass.js';
import { baseVertexShader, poissonFragmentShader } from '../shaders/index.js';

/**
 * Poisson Pressure Solver Pass
 * Iteratively solves the pressure equation using Jacobi iteration
 */
export class PoissonPass extends SimulationPass {
  constructor(params) {
    super({
      common: params.common,
      material: {
        vertexShader: baseVertexShader,
        fragmentShader: poissonFragmentShader,
        uniforms: {
          boundarySpace: { value: params.boundarySpace },
          pressure: { value: params.dst_.texture },
          divergence: { value: params.src.texture },
          px: { value: params.cellScale }
        }
      },
      output: params.dst,
      output0: params.dst_,
      output1: params.dst
    });
    this.init();
  }

  update(params) {
    let input, output;

    for (let i = 0; i < params.iterations; i++) {
      if (i % 2 === 0) {
        input = this.props.output0;
        output = this.props.output1;
      } else {
        input = this.props.output1;
        output = this.props.output0;
      }

      this.uniforms.pressure.value = input.texture;
      this.props.output = output;
      super.update();
    }

    return output;
  }
}
