import { Engine, WebGPUEngine } from '@babylonjs/core';

export type ActiveBackend = 'WebGPU' | 'WebGL2';

export class EngineManager {
  private engine: Engine | WebGPUEngine | null = null;
  private backend: ActiveBackend = 'WebGL2';
  private readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  public async initialize(): Promise<Engine | WebGPUEngine> {
    const webGpuSupported = await WebGPUEngine.IsSupportedAsync;

    if (webGpuSupported) {
      const webGpuEngine = new WebGPUEngine(this.canvas, {
        adaptToDeviceRatio: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
      await webGpuEngine.initAsync();
      this.engine = webGpuEngine;
      this.backend = 'WebGPU';
    } else {
      this.engine = new Engine(
        this.canvas,
        true,
        {
          preserveDrawingBuffer: false,
          stencil: true,
          powerPreference: 'high-performance',
          adaptToDeviceRatio: true
        },
        true
      );
      this.backend = 'WebGL2';
    }

    window.addEventListener('resize', this.handleResize);
    return this.engine;
  }

  private handleResize = (): void => {
    this.engine?.resize();
  };

  public getEngine(): Engine | WebGPUEngine {
    if (!this.engine) {
      throw new Error('Engine henüz başlatılmadı.');
    }
    return this.engine;
  }

  public getBackend(): ActiveBackend {
    return this.backend;
  }

  public dispose(): void {
    window.removeEventListener('resize', this.handleResize);
    this.engine?.dispose();
    this.engine = null;
  }
}
