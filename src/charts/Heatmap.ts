import { Shader } from '../core/Shader';
import { Buffer } from '../core/Buffer';
import { Camera } from '../renderer/Camera';

const VERTEX_SHADER = `#version 300 es
layout(location = 0) in vec2 a_position;
layout(location = 1) in vec2 a_texCoord;

uniform mat4 u_viewProjection;
uniform vec2 u_scale;
uniform vec2 u_offset;

out vec2 v_texCoord;

void main() {
  vec2 pos = a_position * u_scale + u_offset;
  gl_Position = u_viewProjection * vec4(pos, 0.0, 1.0);
  v_texCoord = a_texCoord;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision mediump float;

in vec2 v_texCoord;
uniform sampler2D u_texture;
uniform vec4 u_colorMap[5]; // Simple colormap with 5 stops

out vec4 outColor;

vec4 getColor(float value) {
    // Simple gradient mapping: Blue -> Cyan -> Green -> Yellow -> Red
    // Value assumed 0.0 to 1.0
    
    if (value < 0.25) return mix(u_colorMap[0], u_colorMap[1], value * 4.0);
    if (value < 0.5) return mix(u_colorMap[1], u_colorMap[2], (value - 0.25) * 4.0);
    if (value < 0.75) return mix(u_colorMap[2], u_colorMap[3], (value - 0.5) * 4.0);
    return mix(u_colorMap[3], u_colorMap[4], (value - 0.75) * 4.0);
}

void main() {
  float value = texture(u_texture, v_texCoord).r;
  outColor = getColor(value);
}
`;

export class Heatmap {
    private gl: WebGL2RenderingContext;
    private shader: Shader;
    private buffer: Buffer;
    private texture: WebGLTexture;
    private scale: Float32Array = new Float32Array([1, 1]);
    private offset: Float32Array = new Float32Array([0, 0]);

    constructor(gl: WebGL2RenderingContext) {
        this.gl = gl;
        this.shader = new Shader(gl, VERTEX_SHADER, FRAGMENT_SHADER);
        this.buffer = new Buffer(gl);

        const tex = gl.createTexture();
        if (!tex) throw new Error("Failed to create texture");
        this.texture = tex;

        this.initQuad();
        this.initColormap();
    }

    private initQuad(): void {
        // Unit quad
        const vertices = new Float32Array([
            0, 0, 0, 0,
            1, 0, 1, 0,
            0, 1, 0, 1,
            1, 1, 1, 1,
        ]);

        this.buffer.setData(vertices, this.gl.STATIC_DRAW);
        this.buffer.setVertexCount(4);

        const stride = 4 * 4;
        this.buffer.enableAttribute(0, 2, this.gl.FLOAT, false, stride, 0);
        this.buffer.enableAttribute(1, 2, this.gl.FLOAT, false, stride, 2 * 4);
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

        // We need to set array uniform
        const loc = this.gl.getUniformLocation(this.shader['program'], 'u_colorMap');
        if (loc) {
            this.gl.uniform4fv(loc, colors);
        }
    }

    public setData(data: Float32Array, width: number, height: number, xMin: number, xMax: number, yMin: number, yMax: number): void {
        this.scale[0] = xMax - xMin;
        this.scale[1] = yMax - yMin;
        this.offset[0] = xMin;
        this.offset[1] = yMin;

        this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
        this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.R32F, width, height, 0, this.gl.RED, this.gl.FLOAT, data);

        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
    }

    public render(camera: Camera): void {
        this.shader.use();
        this.shader.setUniformMatrix4fv('u_viewProjection', camera.getViewProjectionMatrix() as Float32List);

        const locScale = this.shader.getUniformLocation('u_scale');
        if (locScale) this.gl.uniform2fv(locScale, this.scale);

        const locOffset = this.shader.getUniformLocation('u_offset');
        if (locOffset) this.gl.uniform2fv(locOffset, this.offset);

        this.gl.activeTexture(this.gl.TEXTURE0);
        this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
        this.shader.setUniform1f('u_texture', 0);

        this.buffer.bind();
        this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
        this.buffer.unbind();
    }
}
