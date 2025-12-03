import { mat4, vec3 } from '../math';

export class Camera3D {
    private projectionMatrix: mat4;
    private viewMatrix: mat4;
    private viewProjectionMatrix: mat4;

    private position: vec3;
    private target: vec3;
    private up: vec3;

    private fov: number = 45 * Math.PI / 180;
    private aspectRatio: number = 1.0;
    private near: number = 0.1;
    private far: number = 100.0;

    // Spherical coordinates for orbit
    private radius: number = 5.0;
    private theta: number = 0; // Horizontal angle
    private phi: number = Math.PI / 4; // Vertical angle

    constructor() {
        this.projectionMatrix = mat4.create();
        this.viewMatrix = mat4.create();
        this.viewProjectionMatrix = mat4.create();

        this.position = vec3.create();
        this.target = vec3.fromValues(0, 0, 0);
        this.up = vec3.fromValues(0, 1, 0);

        this.updatePositionFromSpherical();
        this.updateMatrices();
    }

    public setAspectRatio(ratio: number): void {
        this.aspectRatio = ratio;
        this.updateMatrices();
    }

    public orbit(deltaTheta: number, deltaPhi: number): void {
        this.theta += deltaTheta;
        this.phi += deltaPhi;

        // Clamp phi to avoid flipping
        const epsilon = 0.001;
        this.phi = Math.max(epsilon, Math.min(Math.PI - epsilon, this.phi));

        this.updatePositionFromSpherical();
        this.updateMatrices();
    }

    public zoom(delta: number): void {
        this.radius = Math.max(0.1, this.radius + delta);
        this.updatePositionFromSpherical();
        this.updateMatrices();
    }

    public getViewProjectionMatrix(): mat4 {
        return this.viewProjectionMatrix;
    }

    public getPosition(): vec3 {
        return this.position;
    }

    private updatePositionFromSpherical(): void {
        // Spherical to Cartesian
        // x = r * sin(phi) * sin(theta)
        // y = r * cos(phi)
        // z = r * sin(phi) * cos(theta)

        this.position[0] = this.radius * Math.sin(this.phi) * Math.sin(this.theta);
        this.position[1] = this.radius * Math.cos(this.phi);
        this.position[2] = this.radius * Math.sin(this.phi) * Math.cos(this.theta);

        // Add target to position if we want to orbit around a non-zero point
        vec3.add(this.position, this.position, this.target);
    }

    private updateMatrices(): void {
        mat4.perspective(this.projectionMatrix, this.fov, this.aspectRatio, this.near, this.far);
        mat4.lookAt(this.viewMatrix, this.position, this.target, this.up);
        mat4.multiply(this.viewProjectionMatrix, this.projectionMatrix, this.viewMatrix);
    }
}
