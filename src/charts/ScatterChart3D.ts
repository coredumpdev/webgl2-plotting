import { Shader } from '../core/Shader';
import { Buffer } from '../core/Buffer';
import { Camera3D } from '../renderer/Camera3D';

const VERTEX_SHADER = `#version 300 es
layout(location = 0) in vec3 a_position;

uniform mat4 u_viewProjection;
uniform float u_pointSize;
uniform vec4 u_color;

out vec4 v_color;

void main() {
  gl_Position = u_viewProjection * vec4(a_position, 1.0);
  gl_PointSize = u_pointSize;
  v_color = u_color;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision mediump float;

in vec4 v_color;
out vec4 outColor;

void main() {
  vec2 coord = gl_PointCoord - vec2(0.5);
  if(length(coord) > 0.5)
      discard;
  outColor = v_color;
}
`;

export class ScatterChart3D {
    private gl: WebGL2RenderingContext;
    private shader: Shader;
    private buffer: Buffer;
    private color: Float32Array;
    private pointSize: number = 5.0;

    constructor(gl: WebGL2RenderingContext) {
        this.gl = gl;
        this.shader = new Shader(gl, VERTEX_SHADER, FRAGMENT_SHADER);
        this.buffer = new Buffer(gl);
        this.color = new Float32Array([0.0, 0.0, 1.0, 1.0]);
    }

    public setData(data: Float32Array): void {
        this.buffer.setData(data, this.gl.DYNAMIC_DRAW);
        this.buffer.setVertexCount(data.length / 3); // 3 components per vertex

        this.buffer.enableAttribute(0, 3, this.gl.FLOAT, false, 0, 0);
    }

    public setColor(r: number, g: number, b: number, a: number = 1.0): void {
        this.color = new Float32Array([r, g, b, a]);
    }

    public setPointSize(size: number): void {
        this.pointSize = size;
    }

    public render(camera: Camera3D): void {
        this.gl.enable(this.gl.DEPTH_TEST);

        this.shader.use();
        this.shader.setUniformMatrix4fv('u_viewProjection', camera.getViewProjectionMatrix() as Float32List);
        this.shader.setUniform4fv('u_color', this.color);
        this.shader.setUniform1f('u_pointSize', this.pointSize);

        this.buffer.bind();
        this.gl.drawArrays(this.gl.POINTS, 0, this.buffer.getVertexCount());
        this.buffer.unbind();

        this.gl.disable(this.gl.DEPTH_TEST);
    }
}
