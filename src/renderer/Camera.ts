import { mat4, vec3 } from '../math';

export class Camera {
    private projectionMatrix: mat4;
    private viewMatrix: mat4;
    private viewProjectionMatrix: mat4;

    private position: vec3;
    private zoom: number = 1.0;
    private aspectRatio: number = 1.0;

    constructor() {
        this.projectionMatrix = mat4.create();
        this.viewMatrix = mat4.create();
        this.viewProjectionMatrix = mat4.create();
        this.position = vec3.fromValues(0, 0, 0);

        this.updateMatrices();
    }

    public setAspectRatio(ratio: number): void {
        this.aspectRatio = ratio;
        this.updateMatrices();
    }

    public setPosition(x: number, y: number): void {
        this.position[0] = x;
        this.position[1] = y;
        this.updateMatrices();
    }

    public setZoom(zoom: number): void {
        this.zoom = zoom;
        this.updateMatrices();
    }

    public getZoom(): number {
        return this.zoom;
    }

    public getPosition(): vec3 {
        return this.position;
    }

    public getViewProjectionMatrix(): mat4 {
        return this.viewProjectionMatrix;
    }

    private updateMatrices(): void {


        const width = 2.0 * this.aspectRatio / this.zoom;
        const height = 2.0 / this.zoom;

        const left = -width / 2 + this.position[0];
        const right = width / 2 + this.position[0];
        const bottom = -height / 2 + this.position[1];
        const top = height / 2 + this.position[1];

        mat4.ortho(this.projectionMatrix, left, right, bottom, top, -1, 1);

        mat4.identity(this.viewMatrix);


        mat4.multiply(this.viewProjectionMatrix, this.projectionMatrix, this.viewMatrix);
    }
}
