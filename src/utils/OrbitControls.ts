import { Camera3D } from '../renderer/Camera3D';

export class OrbitControls {
    private canvas: HTMLCanvasElement;
    private camera: Camera3D;
    private isDragging: boolean = false;
    private lastMouseX: number = 0;
    private lastMouseY: number = 0;

    constructor(canvas: HTMLCanvasElement, camera: Camera3D) {
        this.canvas = canvas;
        this.camera = camera;

        this.canvas.addEventListener('mousedown', this.onMouseDown.bind(this));
        window.addEventListener('mousemove', this.onMouseMove.bind(this));
        window.addEventListener('mouseup', this.onMouseUp.bind(this));
        this.canvas.addEventListener('wheel', this.onWheel.bind(this), { passive: false });
    }

    private onMouseDown(e: MouseEvent): void {
        if (e.button === 0) { // Left click
            this.isDragging = true;
            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;
            this.canvas.style.cursor = 'grabbing';
        }
    }

    private onMouseMove(e: MouseEvent): void {
        if (!this.isDragging) return;

        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;

        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;

        const sensitivity = 0.01;
        this.camera.orbit(-dx * sensitivity, -dy * sensitivity);
    }

    private onMouseUp(): void {
        this.isDragging = false;
        this.canvas.style.cursor = 'default';
    }

    private onWheel(e: WheelEvent): void {
        e.preventDefault();
        const sensitivity = 0.005;
        this.camera.zoom(e.deltaY * sensitivity);
    }
}
