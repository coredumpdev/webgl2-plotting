import './style.css'
import { WebGLContext } from './core/WebGLContext'
import { Renderer } from './renderer/Renderer'
import { Camera } from './renderer/Camera'
import { LineChart } from './charts/LineChart'
import { ScatterChart } from './charts/ScatterChart'
import { SVGAxes } from './charts/SVGAxes'
import { ChartControls } from './utils/ChartControls'
import { CrosshairCursor } from './utils/CrosshairCursor'
import { Camera3D } from './renderer/Camera3D'
import { OrbitControls } from './utils/OrbitControls'
import { ScatterChart3D } from './charts/ScatterChart3D'
import { Axes3D } from './charts/Axes3D'
import { BarChart } from './charts/BarChart'
import { Heatmap } from './charts/Heatmap'
import { SurfaceChart3D } from './charts/SurfaceChart3D'

const app = document.querySelector<HTMLDivElement>('#app')!

// SciChart Dark Theme Colors
const THEME = {
  BACKGROUND: '#1c1c1e',
  GRID: '#333333',
  AXIS: '#555555',
  TEXT: '#AAAAAA',
  SERIES_1: '#50C7E0', // Cyan
  SERIES_2: '#F48420', // Orange
  SERIES_3: '#EC0F6C', // Pink
};

app.innerHTML = `
  <div style="background-color: ${THEME.BACKGROUND}; color: ${THEME.TEXT}; font-family: 'Inter', sans-serif; height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center;">
    <h1 style="margin-bottom: 20px;">WebGL2 Scientific Plotting</h1>
    <div id="plot-container" style="position: relative; width: 800px; height: 600px; border: 1px solid ${THEME.AXIS}; background-color: ${THEME.BACKGROUND};">
        <canvas id="plot-canvas" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: block; z-index: 1;"></canvas>
    </div>
    <div class="controls" style="margin-top: 20px; display: flex; gap: 10px; align-items: center;">
      <select id="chart-selector" style="padding: 8px; border-radius: 4px; background: #333; color: white; border: 1px solid #555;">
        <option value="line-scatter">2D Line & Scatter</option>
        <option value="bar">2D Bar Chart</option>
        <option value="heatmap">2D Heatmap</option>
        <option value="scatter-3d">3D Scatter</option>
        <option value="surface-3d">3D Surface</option>
      </select>
      <button id="toggle-animate" style="padding: 8px 16px; background: ${THEME.SERIES_1}; border: none; border-radius: 4px; color: #000; font-weight: bold; cursor: pointer;">Pause/Resume</button>
      <p style="font-size: 14px; margin-left: 10px;">Controls: Pan/Zoom (2D), Orbit (3D), Reset (R)</p>
    </div>
  </div>
`

const context = new WebGLContext('plot-canvas');
const renderer = new Renderer(context);

// --- 2D Components ---
const camera2D = new Camera();
const axes2D = new SVGAxes('plot-container');
axes2D.setXTicks({ size: 10, color: THEME.AXIS });
axes2D.setYTicks({ size: 10, color: THEME.AXIS });
new ChartControls(context.getCanvas(), camera2D);
new CrosshairCursor('plot-container', camera2D);

const lineChart = new LineChart(context.getGL());
lineChart.setColor(0.31, 0.78, 0.88, 1.0); // #50C7E0
const scatterChart = new ScatterChart(context.getGL());
scatterChart.setColor(0.96, 0.52, 0.13, 1.0); // #F48420
const barChart = new BarChart(context.getGL());
const heatmap = new Heatmap(context.getGL());

// --- 3D Components ---
const camera3D = new Camera3D();
new OrbitControls(context.getCanvas(), camera3D);
const axes3D = new Axes3D(context.getGL());
const scatterChart3D = new ScatterChart3D(context.getGL());
scatterChart3D.setColor(0.93, 0.06, 0.42, 1.0); // #EC0F6C
const surfaceChart3D = new SurfaceChart3D(context.getGL());

// --- State ---
let currentChart = 'line-scatter';
let isAnimating = true;
let phase = 0;
const numPoints = 1000;

// Data Buffers
const dataLine = new Float32Array(numPoints * 2);
const dataBar = new Float32Array(50 * 2); // 50 bars
const dataHeatmap = new Float32Array(100 * 100); // 100x100 grid
const dataScatter3D = new Float32Array(numPoints * 3);
const dataSurface = new Float32Array(50 * 50); // 50x50 grid

// Initial View
camera2D.setZoom(0.2);
camera2D.setPosition(0, 0);

function handleResize() {
  const canvas = context.getCanvas();
  const ratio = canvas.width / canvas.height;
  camera2D.setAspectRatio(ratio);
  camera3D.setAspectRatio(ratio);
}
handleResize();
window.addEventListener('resize', handleResize);

function updateData() {
  // Line & Scatter 2D
  for (let i = 0; i < numPoints; i++) {
    const x = (i - numPoints / 2) * 0.1;
    const y = Math.sin(x + phase);
    dataLine[i * 2] = x;
    dataLine[i * 2 + 1] = y;
  }
  lineChart.setData(dataLine);

  const scatterData2D = new Float32Array(20);
  for (let i = 0; i < 10; i++) {
    const idx = Math.floor(i * (numPoints / 10));
    scatterData2D[i * 2] = dataLine[idx * 2];
    scatterData2D[i * 2 + 1] = dataLine[idx * 2 + 1];
  }
  scatterChart.setData(scatterData2D);
  scatterChart.setPointSize(10.0);

  // Bar Chart
  for (let i = 0; i < 50; i++) {
    const x = (i - 25) * 1.0;
    const y = Math.cos(x * 0.2 + phase) * 5.0;
    dataBar[i * 2] = x;
    dataBar[i * 2 + 1] = y;
  }
  barChart.setData(dataBar);

  // Heatmap
  for (let y = 0; y < 100; y++) {
    for (let x = 0; x < 100; x++) {
      const u = x / 100;
      const v = y / 100;
      const val = 0.5 + 0.5 * Math.sin(u * 10.0 + phase) * Math.cos(v * 10.0 + phase);
      dataHeatmap[y * 100 + x] = val;
    }
  }
  heatmap.setData(dataHeatmap, 100, 100, -50, 50, -50, 50);

  // Scatter 3D
  for (let i = 0; i < numPoints; i++) {
    const t = i * 0.1;
    dataScatter3D[i * 3] = Math.cos(t + phase);     // x
    dataScatter3D[i * 3 + 1] = (i - numPoints / 2) * 0.05; // y
    dataScatter3D[i * 3 + 2] = Math.sin(t + phase);     // z
  }
  scatterChart3D.setData(dataScatter3D);

  // Surface 3D
  for (let y = 0; y < 50; y++) {
    for (let x = 0; x < 50; x++) {
      const u = (x / 49) * 4 * Math.PI;
      const v = (y / 49) * 4 * Math.PI;
      const h = Math.sin(u + phase) * Math.cos(v + phase);
      dataSurface[y * 50 + x] = h * 2.0;
    }
  }
  surfaceChart3D.setData(dataSurface, 50, 50, -5, 5, -5, 5);
}

renderer.setRenderCallback((deltaTime) => {
  if (isAnimating) {
    phase += deltaTime * 2.0;
    updateData();
  }

  // Toggle SVG axes visibility
  const svg = document.querySelector('svg');
  if (svg) {
    svg.style.display = (currentChart === 'line-scatter' || currentChart === 'bar' || currentChart === 'heatmap') ? 'block' : 'none';
  }

  if (currentChart === 'line-scatter') {
    axes2D.render(camera2D);
    lineChart.render(camera2D);
    scatterChart.render(camera2D);
  } else if (currentChart === 'bar') {
    axes2D.render(camera2D);
    barChart.render(camera2D);
  } else if (currentChart === 'heatmap') {
    axes2D.render(camera2D);
    heatmap.render(camera2D);
  } else if (currentChart === 'scatter-3d') {
    axes3D.render(camera3D);
    scatterChart3D.render(camera3D);
  } else if (currentChart === 'surface-3d') {
    axes3D.render(camera3D);
    surfaceChart3D.render(camera3D);
  }
});

renderer.start();

document.getElementById('toggle-animate')?.addEventListener('click', () => {
  isAnimating = !isAnimating;
});

document.getElementById('chart-selector')?.addEventListener('change', (e) => {
  currentChart = (e.target as HTMLSelectElement).value;

  // Reset cameras for better view when switching
  if (currentChart === 'line-scatter' || currentChart === 'bar' || currentChart === 'heatmap') {
    camera2D.setZoom(0.2);
    camera2D.setPosition(0, 0);
  }
});
