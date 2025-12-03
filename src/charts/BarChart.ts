import { Shader } from '../core/Shader';
import { Buffer } from '../core/Buffer';
import { Camera } from '../renderer/Camera';

const VERTEX_SHADER = `#version 300 es
layout(location = 0) in vec2 a_position;
layout(location = 1) in vec4 a_color;

uniform mat4 u_viewProjection;

out vec4 v_color;

void main() {
  gl_Position = u_viewProjection * vec4(a_position, 0.0, 1.0);
  v_color = a_color;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision mediump float;

in vec4 v_color;
out vec4 outColor;

void main() {
  outColor = v_color;
}
`;

export class BarChart {
    private gl: WebGL2RenderingContext;
    private shader: Shader;
    private buffer: Buffer;
    private barWidth: number = 0.8; // Default width relative to step

    constructor(gl: WebGL2RenderingContext) {
        this.gl = gl;
        this.shader = new Shader(gl, VERTEX_SHADER, FRAGMENT_SHADER);
        this.buffer = new Buffer(gl);
    }

    public setData(data: Float32Array, color: Float32Array = new Float32Array([0.0, 0.8, 1.0, 1.0])): void {
        // Input data: [x, y, x, y, ...]
        // We need to generate triangles for each bar
        // 2 triangles per bar = 6 vertices

        const numBars = data.length / 2;
        const vertices = new Float32Array(numBars * 6 * (2 + 4)); // 6 verts * (2 pos + 4 color)

        let vertexIndex = 0;

        // Calculate step size assuming uniform spacing for simplicity, or just use barWidth
        // If x values are not uniform, barWidth might need to be absolute or calculated differently.
        // For now, let's assume barWidth is in data units.

        const halfWidth = this.barWidth / 2;

        for (let i = 0; i < numBars; i++) {
            const x = data[i * 2];
            const y = data[i * 2 + 1];

            const x1 = x - halfWidth;
            const x2 = x + halfWidth;
            const y1 = 0;
            const y2 = y;

            // Quad vertices: (x1, y1), (x2, y1), (x1, y2), (x1, y2), (x2, y1), (x2, y2)

            const addVertex = (vx: number, vy: number) => {
                vertices[vertexIndex++] = vx;
                vertices[vertexIndex++] = vy;
                vertices[vertexIndex++] = color[0];
                vertices[vertexIndex++] = color[1];
                vertices[vertexIndex++] = color[2];
                vertices[vertexIndex++] = color[3];
            };

            addVertex(x1, y1);
            addVertex(x2, y1);
            addVertex(x1, y2);

            addVertex(x1, y2);
            addVertex(x2, y1);
            addVertex(x2, y2);
        }

        this.buffer.setData(vertices, this.gl.DYNAMIC_DRAW);
        this.buffer.setVertexCount(numBars * 6);

        const stride = 6 * 4;
        this.buffer.enableAttribute(0, 2, this.gl.FLOAT, false, stride, 0); // Pos
        this.buffer.enableAttribute(1, 4, this.gl.FLOAT, false, stride, 2 * 4); // Color
    }

    public setBarWidth(width: number): void {
        this.barWidth = width;
    }

    public render(camera: Camera): void {
        this.shader.use();
        this.shader.setUniformMatrix4fv('u_viewProjection', camera.getViewProjectionMatrix() as Float32List);

        this.buffer.bind();
        this.gl.drawArrays(this.gl.TRIANGLES, 0, this.buffer.getVertexCount());
        this.buffer.unbind();
    }
}
