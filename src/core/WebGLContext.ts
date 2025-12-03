export class WebGLContext {
    private canvas: HTMLCanvasElement;
    private gl: WebGL2RenderingContext;

    constructor(canvasId: string) {
        const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
        if (!canvas) {
            throw new Error(`Canvas element with id '${canvasId}' not found`);
        }
        this.canvas = canvas;

        const gl = this.canvas.getContext('webgl2');
        if (!gl) {
            throw new Error('WebGL2 not supported');
        }
        this.gl = gl;

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    public getGL(): WebGL2RenderingContext {
        return this.gl;
    }

    public getCanvas(): HTMLCanvasElement {
        return this.canvas;
    }

    public resize(): void {
        const displayWidth = this.canvas.clientWidth;
        const displayHeight = this.canvas.clientHeight;

        if (this.canvas.width !== displayWidth || this.canvas.height !== displayHeight) {
            this.canvas.width = displayWidth;
            this.canvas.height = displayHeight;
            this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        }
    }
}
