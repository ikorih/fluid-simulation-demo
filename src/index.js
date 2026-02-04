/**
 * Fluid Simulation Library
 * Main export file
 */

// Configuration
export { FluidConfig } from './config.js';

// Main Application
export { FluidApp } from './FluidApp.js';
export { FluidAppVariant } from './FluidAppVariant.js';

// Core modules
export { Common, MouseTracker, Output } from './core/index.js';

// Simulation passes
export {
  SimulationPass,
  AdvectionPass,
  ExternalForcePass,
  CircularMotionPass,
  MotionPass,
  DivergencePass,
  PoissonPass,
  PressurePass,
  FluidSimulation
} from './simulation/index.js';

// Shaders
export * as Shaders from './shaders/index.js';

// Variations
export { ColorSchemes } from './variations/colorSchemes.js';
export { MotionPatterns } from './variations/motionPatterns.js';

// Utils
export { pingpong } from './utils/pingpong.js';
