export class Shader {
    private gl: WebGL2RenderingContext;
    private program: WebGLProgram;
    private uniforms: Map<string, WebGLUniformLocation> = new Map();
    private attributes: Map<string, number> = new Map();

    constructor(gl: WebGL2RenderingContext, vertexSource: string, fragmentSource: string) {
        this.gl = gl;
        const vertexShader = this.compileShader(gl.VERTEX_SHADER, vertexSource);
        const fragmentShader = this.compileShader(gl.FRAGMENT_SHADER, fragmentSource);

        const program = gl.createProgram();
        if (!program) {
            throw new Error('Failed to create WebGL program');
        }
        this.program = program;

        gl.attachShader(this.program, vertexShader);
        gl.attachShader(this.program, fragmentShader);
        gl.linkProgram(this.program);

        if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
            const info = gl.getProgramInfoLog(this.program);
            throw new Error(`Could not link WebGL program: ${info}`);
        }


        gl.deleteShader(vertexShader);
        gl.deleteShader(fragmentShader);
    }

    private compileShader(type: number, source: string): WebGLShader {
        const shader = this.gl.createShader(type);
        if (!shader) {
            throw new Error('Failed to create WebGL shader');
        }

        this.gl.shaderSource(shader, source);
        this.gl.compileShader(shader);

        if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
            const info = this.gl.getShaderInfoLog(shader);
            this.gl.deleteShader(shader);
            throw new Error(`Could not compile WebGL shader: ${info}`);
        }

        return shader;
    }

    public use(): void {
        this.gl.useProgram(this.program);
    }

    public getUniformLocation(name: string): WebGLUniformLocation | null {
        if (this.uniforms.has(name)) {
            return this.uniforms.get(name)!;
        }
        const location = this.gl.getUniformLocation(this.program, name);
        if (location) {
            this.uniforms.set(name, location);
        }
        return location;
    }

    public getAttribLocation(name: string): number {
        if (this.attributes.has(name)) {
            return this.attributes.get(name)!;
        }
        const location = this.gl.getAttribLocation(this.program, name);
        if (location !== -1) {
            this.attributes.set(name, location);
        }
        return location;
    }

    public setUniformMatrix4fv(name: string, matrix: Float32List): void {
        const loc = this.getUniformLocation(name);
        if (loc) {
            this.gl.uniformMatrix4fv(loc, false, matrix);
        }
    }

    public setUniform4fv(name: string, vector: Float32Array): void {
        const loc = this.getUniformLocation(name);
        if (loc) {
            this.gl.uniform4fv(loc, vector);
        }
    }

    public setUniform1f(name: string, value: number): void {
        const loc = this.getUniformLocation(name);
        if (loc) {
            this.gl.uniform1f(loc, value);
        }
    }
}
