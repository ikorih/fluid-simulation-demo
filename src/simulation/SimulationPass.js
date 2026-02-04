/**
 * Base Simulation Pass Class
 * All simulation passes extend this class
 */
export class SimulationPass {
  constructor(params) {
    this.props = params;
    this.uniforms = params.material?.uniforms;
  }

  init() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    if (this.uniforms) {
      this.material = new THREE.RawShaderMaterial(this.props.material);
      this.geometry = new THREE.PlaneGeometry(2, 2);
      this.plane = new THREE.Mesh(this.geometry, this.material);
      this.scene.add(this.plane);
    }
  }

  update() {
    this.props.common.renderer.setRenderTarget(this.props.output);
    this.props.common.renderer.render(this.scene, this.camera);
    this.props.common.renderer.setRenderTarget(null);
  }
}
