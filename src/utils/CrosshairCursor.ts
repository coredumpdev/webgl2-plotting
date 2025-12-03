import { Camera } from '../renderer/Camera';

export class CrosshairCursor {
    private container: HTMLElement;
    private camera: Camera;
    private verticalLine: HTMLDivElement;
    private horizontalLine: HTMLDivElement;
    private tooltip: HTMLDivElement;
    private isVisible: boolean = false;

    constructor(containerId: string, camera: Camera) {
        const container = document.getElementById(containerId);
        if (!container) throw new Error(`Container ${containerId} not found`);
        this.container = container;
        this.camera = camera;

        // Create elements
        this.verticalLine = this.createLine('vertical');
        this.horizontalLine = this.createLine('horizontal');
        this.tooltip = this.createTooltip();

        this.container.appendChild(this.verticalLine);
        this.container.appendChild(this.horizontalLine);
        this.container.appendChild(this.tooltip);

        // Listeners
        this.container.addEventListener('mousemove', this.onMouseMove.bind(this));
        this.container.addEventListener('mouseleave', this.onMouseLeave.bind(this));
        this.container.addEventListener('mouseenter', this.onMouseEnter.bind(this));
    }

    private createLine(orientation: 'vertical' | 'horizontal'): HTMLDivElement {
        const line = document.createElement('div');
        line.style.position = 'absolute';
        line.style.backgroundColor = '#F48420'; // SciChart Orange
        line.style.pointerEvents = 'none';
        line.style.display = 'none';

        if (orientation === 'vertical') {
            line.style.width = '1px';
            line.style.height = '100%';
            line.style.top = '0';
        } else {
            line.style.height = '1px';
            line.style.width = '100%';
            line.style.left = '0';
        }
        return line;
    }

    private createTooltip(): HTMLDivElement {
        const tooltip = document.createElement('div');
        tooltip.style.position = 'absolute';
        tooltip.style.backgroundColor = 'rgba(28, 28, 30, 0.9)'; // Dark background
        tooltip.style.color = '#fff';
        tooltip.style.padding = '4px 8px';
        tooltip.style.borderRadius = '4px';
        tooltip.style.fontSize = '12px';
        tooltip.style.fontFamily = 'Inter, system-ui, sans-serif';
        tooltip.style.pointerEvents = 'none';
        tooltip.style.display = 'none';
        tooltip.style.border = '1px solid #50C7E0'; // SciChart Blue border
        return tooltip;
    }

    private onMouseEnter(): void {
        this.isVisible = true;
        this.verticalLine.style.display = 'block';
        this.horizontalLine.style.display = 'block';
        this.tooltip.style.display = 'block';
    }

    private onMouseLeave(): void {
        this.isVisible = false;
        this.verticalLine.style.display = 'none';
        this.horizontalLine.style.display = 'none';
        this.tooltip.style.display = 'none';
    }

    private onMouseMove(e: MouseEvent): void {
        if (!this.isVisible) return;

        const rect = this.container.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Update lines
        this.verticalLine.style.left = `${x}px`;
        this.horizontalLine.style.top = `${y}px`;

        // Calculate data coordinates
        // We need to unproject screen coordinates to world coordinates
        // Similar logic to ChartControls, maybe we should extract it

        const zoom = this.camera.getZoom();
        const viewHeight = 2.0 / zoom;
        const viewWidth = viewHeight * (this.container.clientWidth / this.container.clientHeight);
        const pos = this.camera.getPosition();

        const ndcX = (x / this.container.clientWidth) * 2 - 1;
        const ndcY = -((y / this.container.clientHeight) * 2 - 1);

        const worldX = pos[0] + ndcX * (viewWidth / 2);
        const worldY = pos[1] + ndcY * (viewHeight / 2);

        // Update tooltip
        this.tooltip.textContent = `X: ${worldX.toFixed(2)}, Y: ${worldY.toFixed(2)}`;

        // Position tooltip near cursor but keep it within bounds
        const tooltipX = x + 10;
        const tooltipY = y + 10;

        this.tooltip.style.left = `${tooltipX}px`;
        this.tooltip.style.top = `${tooltipY}px`;
    }
}
