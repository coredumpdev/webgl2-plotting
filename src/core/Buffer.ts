export class Buffer {
    private gl: WebGL2RenderingContext;
    private vbo: WebGLBuffer;
    private vao: WebGLVertexArrayObject;
    private vertexCount: number = 0;

    constructor(gl: WebGL2RenderingContext) {
        this.gl = gl;

        const vbo = gl.createBuffer();
        if (!vbo) throw new Error('Failed to create VBO');
        this.vbo = vbo;

        const vao = gl.createVertexArray();
        if (!vao) throw new Error('Failed to create VAO');
        this.vao = vao;
    }

    public bind(): void {
        this.gl.bindVertexArray(this.vao);
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.vbo);
    }

    public unbind(): void {
        this.gl.bindVertexArray(null);
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, null);
    }

    public setData(data: Float32Array, usage: number = this.gl.STATIC_DRAW): void {
        this.bind();
        this.gl.bufferData(this.gl.ARRAY_BUFFER, data, usage);

    }

    public setVertexCount(count: number): void {
        this.vertexCount = count;
    }

    public getVertexCount(): number {
        return this.vertexCount;
    }

    public enableAttribute(location: number, size: number, type: number, normalized: boolean, stride: number, offset: number): void {
        this.bind();
        this.gl.vertexAttribPointer(location, size, type, normalized, stride, offset);
        this.gl.enableVertexAttribArray(location);
    }

    public destroy(): void {
        this.gl.deleteBuffer(this.vbo);
        this.gl.deleteVertexArray(this.vao);
    }
}
