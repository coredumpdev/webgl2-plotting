import { Camera } from '../renderer/Camera';
import { vec4, mat4 } from '../math';

export interface TickConfig {
    step?: number;
    size: number;
    color: string;
}

export class SVGAxes {
    private container: HTMLElement;
    private svg: SVGSVGElement;
    private width: number = 0;
    private height: number = 0;

    private xTickConfig: TickConfig | null = null;
    private yTickConfig: TickConfig | null = null;

    constructor(containerId: string) {
        const container = document.getElementById(containerId);
        if (!container) throw new Error(`Container ${containerId} not found`);
        this.container = container;

        this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        this.svg.style.position = 'absolute';
        this.svg.style.top = '0';
        this.svg.style.left = '0';
        this.svg.style.zIndex = '0';
        this.svg.style.pointerEvents = 'none';
        this.container.appendChild(this.svg);

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    public resize(): void {
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;
        this.svg.setAttribute('width', this.width.toString());
        this.svg.setAttribute('height', this.height.toString());
    }

    public setXTicks(config: TickConfig): void {
        this.xTickConfig = config;
    }

    public setYTicks(config: TickConfig): void {
        this.yTickConfig = config;
    }

    private calculateNiceStep(min: number, max: number): number {
        const range = max - min;
        const targetTickCount = 10;
        const roughStep = range / targetTickCount;

        const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
        const normalizedStep = roughStep / magnitude;

        let niceStep;
        if (normalizedStep < 1.5) niceStep = 1;
        else if (normalizedStep < 3) niceStep = 2;
        else if (normalizedStep < 7) niceStep = 5;
        else niceStep = 10;

        return niceStep * magnitude;
    }

    public render(camera: Camera): void {

        while (this.svg.firstChild) {
            this.svg.removeChild(this.svg.firstChild);
        }

        const vpMatrix = camera.getViewProjectionMatrix();

        const project = (x: number, y: number): [number, number] | null => {
            const v = vec4.fromValues(x, y, 0, 1);
            vec4.transformMat4(v, v, vpMatrix);

            if (v[3] === 0) return null;

            const ndcX = v[0] / v[3];
            const ndcY = v[1] / v[3];

            const svgX = (ndcX + 1) * 0.5 * this.width;
            const svgY = (1 - ndcY) * 0.5 * this.height;

            return [svgX, svgY];
        };

        const invVP = mat4.create();
        mat4.invert(invVP, vpMatrix);

        const getCorner = (ndcX: number, ndcY: number) => {
            const v = vec4.fromValues(ndcX, ndcY, 0, 1);
            vec4.transformMat4(v, v, invVP);
            return [v[0], v[1]];
        };

        const bl = getCorner(-1, -1);
        const tr = getCorner(1, 1);
        const br = getCorner(1, -1);
        const tl = getCorner(-1, 1);

        const xs = [bl[0], tr[0], br[0], tl[0]];
        const ys = [bl[1], tr[1], br[1], tl[1]];

        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);


        if (minY <= 0 && maxY >= 0) {
            const p1 = project(minX, 0);
            const p2 = project(maxX, 0);
            if (p1 && p2) this.drawLine(p1[0], p1[1], p2[0], p2[1], '#666', 2);
        }


        if (minX <= 0 && maxX >= 0) {
            const p1 = project(0, minY);
            const p2 = project(0, maxY);
            if (p1 && p2) this.drawLine(p1[0], p1[1], p2[0], p2[1], '#666', 2);
        }

        if (this.xTickConfig) {
            const { size, color } = this.xTickConfig;
            const step = this.xTickConfig.step || this.calculateNiceStep(minX, maxX);

            const start = Math.floor(minX / step) * step;
            const end = Math.ceil(maxX / step) * step;

            for (let x = start; x <= end; x += step) {
                if (Math.abs(x) < 1e-10) continue;
                const p = project(x, 0);
                if (p) {

                    this.drawLine(p[0], p[1] - size / 2, p[0], p[1] + size / 2, color, 1);

                    const pTop = project(x, maxY);
                    const pBot = project(x, minY);
                    if (pTop && pBot) this.drawLine(pTop[0], pTop[1], pBot[0], pBot[1], '#333', 1);

                    this.drawText(parseFloat(x.toPrecision(6)).toString(), p[0], p[1] + size + 10, color);
                }
            }
        }

        if (this.yTickConfig) {
            const { size, color } = this.yTickConfig;
            const step = this.yTickConfig.step || this.calculateNiceStep(minY, maxY);

            const start = Math.floor(minY / step) * step;
            const end = Math.ceil(maxY / step) * step;

            for (let y = start; y <= end; y += step) {
                if (Math.abs(y) < 1e-10) continue;
                const p = project(0, y);
                if (p) {

                    this.drawLine(p[0] - size / 2, p[1], p[0] + size / 2, p[1], color, 1);

                    const pLeft = project(minX, y);
                    const pRight = project(maxX, y);
                    if (pLeft && pRight) this.drawLine(pLeft[0], pLeft[1], pRight[0], pRight[1], '#333', 1);

                    this.drawText(parseFloat(y.toPrecision(6)).toString(), p[0] - size - 10, p[1] + 4, color, 'end');
                }
            }
        }
    }

    private drawLine(x1: number, y1: number, x2: number, y2: number, color: string, width: number) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', x1.toString());
        line.setAttribute('y1', y1.toString());
        line.setAttribute('x2', x2.toString());
        line.setAttribute('y2', y2.toString());
        line.setAttribute('stroke', color);
        line.setAttribute('stroke-width', width.toString());
        this.svg.appendChild(line);
    }

    private drawText(text: string, x: number, y: number, color: string, anchor: string = 'middle') {
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', x.toString());
        t.setAttribute('y', y.toString());
        t.setAttribute('fill', color);
        t.setAttribute('text-anchor', anchor);
        t.setAttribute('font-family', 'Inter, system-ui, sans-serif');
        t.setAttribute('font-size', '12');
        t.textContent = text;
        this.svg.appendChild(t);
    }
}
