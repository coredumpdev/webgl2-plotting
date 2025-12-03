import { WebGLContext } from '../core/WebGLContext';

export class Renderer {

    private gl: WebGL2RenderingContext;
    private isRunning: boolean = false;
    private renderCallback: ((deltaTime: number) => void) | null = null;
    private lastTime: number = 0;

    constructor(context: WebGLContext) {

        this.gl = context.getGL();
    }

    public setRenderCallback(callback: (deltaTime: number) => void): void {
        this.renderCallback = callback;
    }

    public start(): void {
        if (this.isRunning) return;
        this.isRunning = true;
        this.lastTime = performance.now();
        this.loop();
    }

    public stop(): void {
        this.isRunning = false;
    }

    private loop = (): void => {
        if (!this.isRunning) return;

        const currentTime = performance.now();
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        this.clear();

        if (this.renderCallback) {
            this.renderCallback(deltaTime);
        }

        requestAnimationFrame(this.loop);
    };

    public clear(): void {
        this.gl.clearColor(0.0, 0.0, 0.0, 0.0);
        this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
    }
}
