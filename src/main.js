import { FluidApp } from './FluidApp.js';
import { FluidConfig } from './config.js';

/**
 * Auto-initialize fluid simulation on elements with [ani-fluid] attribute
 */
function initFluid() {
  const elements = document.querySelectorAll('[ani-fluid]');

  elements.forEach(element => {
    try {
      const app = new FluidApp({
        $wrapper: element,
        allowCursor: true
      });

      // Expose for external control
      window.fluidApp = app;

      app.start();
    } catch (e) {
      console.error('Fluid simulation error:', e);
    }
  });
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFluid);
} else {
  initFluid();
}

// Export for manual initialization
export { FluidApp, FluidConfig };
