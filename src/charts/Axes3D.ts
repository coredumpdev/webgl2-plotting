import { Shader } from '../core/Shader';
import { Buffer } from '../core/Buffer';
import { Camera3D } from '../renderer/Camera3D';

const VERTEX_SHADER = `#version 300 es
layout(location = 0) in vec3 a_position;
layout(location = 1) in vec4 a_color;

uniform mat4 u_viewProjection;

out vec4 v_color;

void main() {
  gl_Position = u_viewProjection * vec4(a_position, 1.0);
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

export class Axes3D {
    private gl: WebGL2RenderingContext;
    private shader: Shader;
    private buffer: Buffer;

    constructor(gl: WebGL2RenderingContext) {
        this.gl = gl;
        this.shader = new Shader(gl, VERTEX_SHADER, FRAGMENT_SHADER);
        this.buffer = new Buffer(gl);

        this.initAxes();
    }

    private initAxes(): void {
        // X (Red), Y (Green), Z (Blue)
        // Each line has 2 vertices (start, end)
        // Each vertex has pos (3) + color (4) = 7 floats
        const data = new Float32Array([
            // X Axis
            -1, 0, 0, 0.5, 0.5, 0.5, 1,
            1, 0, 0, 1.0, 0.0, 0.0, 1,
            // Y Axis
            0, -1, 0, 0.5, 0.5, 0.5, 1,
            0, 1, 0, 0.0, 1.0, 0.0, 1,
            // Z Axis
            0, 0, -1, 0.5, 0.5, 0.5, 1,
            0, 0, 1, 0.0, 0.0, 1.0, 1,
        ]);

        this.buffer.setData(data, this.gl.STATIC_DRAW);
        this.buffer.setVertexCount(6);

        const stride = 7 * 4; // 7 floats * 4 bytes
        this.buffer.enableAttribute(0, 3, this.gl.FLOAT, false, stride, 0); // Pos
        this.buffer.enableAttribute(1, 4, this.gl.FLOAT, false, stride, 3 * 4); // Color
    }

    public render(camera: Camera3D): void {
        this.gl.enable(this.gl.DEPTH_TEST);

        this.shader.use();
        this.shader.setUniformMatrix4fv('u_viewProjection', camera.getViewProjectionMatrix() as Float32List);

        this.buffer.bind();
        this.gl.drawArrays(this.gl.LINES, 0, this.buffer.getVertexCount());
        this.buffer.unbind();

        this.gl.disable(this.gl.DEPTH_TEST);
    }
}
