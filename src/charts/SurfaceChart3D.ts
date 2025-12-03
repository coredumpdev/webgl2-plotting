import { Shader } from '../core/Shader';
import { Buffer } from '../core/Buffer';
import { Camera3D } from '../renderer/Camera3D';

const VERTEX_SHADER = `#version 300 es
layout(location = 0) in vec3 a_position;

uniform mat4 u_viewProjection;
uniform float u_minHeight;
uniform float u_maxHeight;

out float v_height;

void main() {
  gl_Position = u_viewProjection * vec4(a_position, 1.0);
  v_height = (a_position.y - u_minHeight) / (u_maxHeight - u_minHeight);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision mediump float;

in float v_height;
uniform vec4 u_colorMap[5];

out vec4 outColor;

vec4 getColor(float value) {
    if (value < 0.25) return mix(u_colorMap[0], u_colorMap[1], value * 4.0);
    if (value < 0.5) return mix(u_colorMap[1], u_colorMap[2], (value - 0.25) * 4.0);
    if (value < 0.75) return mix(u_colorMap[2], u_colorMap[3], (value - 0.5) * 4.0);
    return mix(u_colorMap[3], u_colorMap[4], (value - 0.75) * 4.0);
}

void main() {
  outColor = getColor(clamp(v_height, 0.0, 1.0));
}
`;

export class SurfaceChart3D {
    private gl: WebGL2RenderingContext;
    private shader: Shader;
    private buffer: Buffer;
    private indexBuffer: WebGLBuffer;
    private indexCount: number = 0;
    private minHeight: number = 0;
    private maxHeight: number = 1;

    constructor(gl: WebGL2RenderingContext) {
        this.gl = gl;
        this.shader = new Shader(gl, VERTEX_SHADER, FRAGMENT_SHADER);
        this.buffer = new Buffer(gl);

        const ibo = gl.createBuffer();
        if (!ibo) throw new Error("Failed to create IBO");
        this.indexBuffer = ibo;

        this.initColormap();
    }

    private initColormap(): void {
        this.shader.use();
        const colors = new Float32Array([
            0.0, 0.0, 1.0, 1.0, // Blue
            0.0, 1.0, 1.0, 1.0, // Cyan
            0.0, 1.0, 0.0, 1.0, // Green
            1.0, 1.0, 0.0, 1.0, // Yellow
            1.0, 0.0, 0.0, 1.0  // Red
        ]);

        const loc = this.gl.getUniformLocation(this.shader['program'], 'u_colorMap');
        if (loc) {
            this.gl.uniform4fv(loc, colors);
        }
    }

    public setData(data: Float32Array, width: number, height: number, xMin: number, xMax: number, zMin: number, zMax: number): void {
        // Generate mesh vertices
        const numVertices = width * height;
        const vertices = new Float32Array(numVertices * 3);

        let vIdx = 0;
        this.minHeight = Number.MAX_VALUE;
        this.maxHeight = Number.MIN_VALUE;

        for (let z = 0; z < height; z++) {
            for (let x = 0; x < width; x++) {
                const xPos = xMin + (x / (width - 1)) * (xMax - xMin);
                const zPos = zMin + (z / (height - 1)) * (zMax - zMin);
                const yPos = data[z * width + x];

                if (yPos < this.minHeight) this.minHeight = yPos;
                if (yPos > this.maxHeight) this.maxHeight = yPos;

                vertices[vIdx++] = xPos;
                vertices[vIdx++] = yPos;
                vertices[vIdx++] = zPos;
            }
        }

        this.buffer.setData(vertices, this.gl.STATIC_DRAW);
        this.buffer.setVertexCount(numVertices);
        this.buffer.enableAttribute(0, 3, this.gl.FLOAT, false, 0, 0);

        // Generate indices for triangle strip
        const indices: number[] = [];
        for (let z = 0; z < height - 1; z++) {
            for (let x = 0; x < width; x++) {
                indices.push(z * width + x);
                indices.push((z + 1) * width + x);
            }
            // Degenerate triangles to stitch rows? Or just separate draw calls?
            // Simplest is separate draw calls or restart index.
            // Let's use GL_TRIANGLES for simplicity of indexing
        }

        // Re-do indices for GL_TRIANGLES
        const triangleIndices: number[] = [];
        for (let z = 0; z < height - 1; z++) {
            for (let x = 0; x < width - 1; x++) {
                const tl = z * width + x;
                const tr = z * width + (x + 1);
                const bl = (z + 1) * width + x;
                const br = (z + 1) * width + (x + 1);

                // Triangle 1
                triangleIndices.push(tl, bl, tr);
                // Triangle 2
                triangleIndices.push(tr, bl, br);
            }
        }

        this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
        this.gl.bufferData(this.gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangleIndices), this.gl.STATIC_DRAW);
        this.indexCount = triangleIndices.length;
    }

    public render(camera: Camera3D): void {
        this.gl.enable(this.gl.DEPTH_TEST);
        // Enable polygon offset to avoid z-fighting if we draw lines on top
        this.gl.enable(this.gl.POLYGON_OFFSET_FILL);
        this.gl.polygonOffset(1.0, 1.0);

        this.shader.use();
        this.shader.setUniformMatrix4fv('u_viewProjection', camera.getViewProjectionMatrix() as Float32List);
        this.shader.setUniform1f('u_minHeight', this.minHeight);
        this.shader.setUniform1f('u_maxHeight', this.maxHeight);

        this.buffer.bind();
        this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);

        this.gl.drawElements(this.gl.TRIANGLES, this.indexCount, this.gl.UNSIGNED_SHORT, 0);

        this.buffer.unbind();
        this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, null);

        this.gl.disable(this.gl.POLYGON_OFFSET_FILL);
        this.gl.disable(this.gl.DEPTH_TEST);
    }
}
