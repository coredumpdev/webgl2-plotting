import { Camera } from '../renderer/Camera';

export class ChartControls {
    private canvas: HTMLCanvasElement;
    private camera: Camera;
    private isDragging: boolean = false;
    private lastMouseX: number = 0;
    private lastMouseY: number = 0;


    private isAreaZooming: boolean = false;
    private selectionBox: HTMLDivElement;
    private startX: number = 0;
    private startY: number = 0;


    private initialZoom: number;
    private initialPosition: Float32Array;

    constructor(canvas: HTMLCanvasElement, camera: Camera) {
        this.canvas = canvas;
        this.camera = camera;


        this.initialZoom = camera.getZoom();
        this.initialPosition = new Float32Array(camera.getPosition());


        this.selectionBox = document.createElement('div');
        this.selectionBox.style.position = 'absolute';
        this.selectionBox.style.border = '1px solid white';
        this.selectionBox.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
        this.selectionBox.style.display = 'none';
        this.selectionBox.style.pointerEvents = 'none';

        if (this.canvas.parentElement) {
            this.canvas.parentElement.appendChild(this.selectionBox);
        }

        this.canvas.addEventListener('mousedown', this.onMouseDown.bind(this));
        window.addEventListener('mousemove', this.onMouseMove.bind(this));
        window.addEventListener('mouseup', this.onMouseUp.bind(this));
        this.canvas.addEventListener('wheel', this.onWheel.bind(this), { passive: false });
        window.addEventListener('keydown', this.onKeyDown.bind(this));


        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    private onKeyDown(e: KeyboardEvent): void {
        if (e.key === 'r' || e.key === 'R') {
            this.camera.setZoom(this.initialZoom);
            this.camera.setPosition(this.initialPosition[0], this.initialPosition[1]);
        }
    }

    private onMouseDown(e: MouseEvent): void {
        if (e.shiftKey) {

            this.isAreaZooming = true;
            const rect = this.canvas.getBoundingClientRect();
            this.startX = e.clientX - rect.left;
            this.startY = e.clientY - rect.top;

            this.selectionBox.style.left = `${this.startX}px`;
            this.selectionBox.style.top = `${this.startY}px`;
            this.selectionBox.style.width = '0px';
            this.selectionBox.style.height = '0px';
            this.selectionBox.style.display = 'block';
        } else {

            this.isDragging = true;
            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;
            this.canvas.style.cursor = 'grabbing';
        }
    }

    private onMouseMove(e: MouseEvent): void {
        if (this.isAreaZooming) {
            const rect = this.canvas.getBoundingClientRect();
            const currentX = e.clientX - rect.left;
            const currentY = e.clientY - rect.top;

            const width = Math.abs(currentX - this.startX);
            const height = Math.abs(currentY - this.startY);
            const left = Math.min(currentX, this.startX);
            const top = Math.min(currentY, this.startY);

            this.selectionBox.style.width = `${width}px`;
            this.selectionBox.style.height = `${height}px`;
            this.selectionBox.style.left = `${left}px`;
            this.selectionBox.style.top = `${top}px`;
        } else if (this.isDragging) {
            const dx = e.clientX - this.lastMouseX;
            const dy = e.clientY - this.lastMouseY;

            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;



            const zoom = this.camera.getZoom();
            const worldHeight = 2.0 / zoom;
            const worldWidth = worldHeight * (this.canvas.width / this.canvas.height);

            const worldDx = -(dx / this.canvas.width) * worldWidth;
            const worldDy = (dy / this.canvas.height) * worldHeight;

            const pos = this.camera.getPosition();
            this.camera.setPosition(pos[0] + worldDx, pos[1] + worldDy);
        }
    }

    private onMouseUp(e: MouseEvent): void {
        if (this.isAreaZooming) {
            this.isAreaZooming = false;
            this.selectionBox.style.display = 'none';


            const rect = this.canvas.getBoundingClientRect();
            const endX = e.clientX - rect.left;
            const endY = e.clientY - rect.top;

            if (Math.abs(endX - this.startX) < 5 || Math.abs(endY - this.startY) < 5) return;




            const centerX = (this.startX + endX) / 2;
            const centerY = (this.startY + endY) / 2;


            const selWidth = Math.abs(endX - this.startX);
            const selHeight = Math.abs(endY - this.startY);


            const zoom = this.camera.getZoom();
            const viewHeight = 2.0 / zoom;
            const viewWidth = viewHeight * (this.canvas.width / this.canvas.height);
            const pos = this.camera.getPosition();


            const ndcX = (centerX / this.canvas.width) * 2 - 1;
            const ndcY = -((centerY / this.canvas.height) * 2 - 1);

            const worldCenterX = pos[0] + ndcX * (viewWidth / 2);
            const worldCenterY = pos[1] + ndcY * (viewHeight / 2);


            const zoomFactor = Math.min(this.canvas.width / selWidth, this.canvas.height / selHeight);
            const newZoom = zoom * zoomFactor;

            this.camera.setPosition(worldCenterX, worldCenterY);
            this.camera.setZoom(newZoom);

        } else if (this.isDragging) {
            this.isDragging = false;
            this.canvas.style.cursor = 'default';
        }
    }

    private onWheel(e: WheelEvent): void {
        e.preventDefault();

        const zoomSensitivity = 0.001;
        const zoom = this.camera.getZoom();
        const newZoom = zoom * (1 - e.deltaY * zoomSensitivity);




        this.camera.setZoom(Math.max(0.0001, newZoom));
    }
}
