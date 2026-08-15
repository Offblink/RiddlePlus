// Global namespace types for Riddle++ modules.
// The app uses the global `RP` namespace loaded via <script> tags (no ES modules).

interface RPSettings {
  language: string;
  apiKey: string;
  apiBase: string;
  model: string;
  systemPrompt: string;
  fontFamily: string;
  fontSize: number;
  charDrawTime: number;
  visionApiKey: string;
  visionApiBase: string;
  visionModel: string;
  imageGenApiKey: string;
  imageGenApiBase: string;
  imageGenModel: string;
  imageGenSize: string;
  drawMode: 'auto' | 'gen';
  binarizeThreshold: number;
}

interface Stroke {
  xs: number[];
  ys: number[];
  ts: number[];
  alpha?: number;
  lastPoint?: { x: number; y: number; t: number };
}

interface InkBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

interface VisionResult {
  text: string;
  drawPrompt: string | null;
}

interface BinarizeOptions {
  algorithm?: 'otsu' | 'fixed';
  threshold?: number;
}

type DrawableImage = HTMLImageElement | HTMLCanvasElement;

interface SettingsCallbacks {
  onPreview?: () => void;
  onLoadExternalImage?: (dataUrl: string) => void;
  onSettingsClose?: () => void;
  onModeChange?: (mode: 'auto' | 'gen') => void;
}

interface RPNamespace {
  INK: string;
  PAPER: string;
  DEFAULTS: RPSettings;

  // canvas.js
  initCanvas(wrapEl: HTMLElement): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D };
  resizeCanvas(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    wrapEl: HTMLElement
  ): { cssW: number; cssH: number; dpr: number };
  drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke, alpha?: number): void;
  redrawAll(ctx: CanvasRenderingContext2D, strokes: Stroke[], cssW: number, cssH: number): void;
  clearCanvas(ctx: CanvasRenderingContext2D, cssW: number, cssH: number): void;
  snapshotCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement;
  getInkBounds(strokes: Stroke[]): InkBounds | null;
  renderImage(
    ctx: CanvasRenderingContext2D,
    image: DrawableImage,
    cssW: number,
    cssH: number
  ): { x: number; y: number; w: number; h: number };

  // recognition.js
  recognizeHandwriting(trace: number[][][], language: string, cssW?: number, cssH?: number): Promise<string | null>;

  // binarize.js
  binarize(source: HTMLCanvasElement | HTMLImageElement, targetCanvas: HTMLCanvasElement, options?: BinarizeOptions): void;

  // api.js
  callLLM(text: string, settings: RPSettings): Promise<string>;
  callVisionLLM(imageBase64: string, settings: RPSettings): Promise<VisionResult>;
  _parseVisionResponse(raw: string): VisionResult;
  generateImage(prompt: string, settings: RPSettings): Promise<HTMLImageElement>;
  _loadImage(src: string): Promise<HTMLImageElement>;

  // animation.js
  fadeCanvas(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, cssW: number, cssH: number, duration?: number): Promise<void>;
  animateText(
    ctx: CanvasRenderingContext2D,
    text: string,
    cssW: number,
    cssH: number,
    settings: RPSettings,
    inkBounds: InkBounds | null
  ): Promise<void>;
  _revealChar(
    ctx: CanvasRenderingContext2D,
    ch: string,
    x: number,
    y: number,
    chW: number,
    fH: number,
    charDrawTime: number
  ): Promise<void>;
  revealImage(ctx: CanvasRenderingContext2D, image: DrawableImage, cssW: number, cssH: number): Promise<void>;

  // settings.js
  loadSettings(): RPSettings;
  saveSettings(settings: RPSettings): void;
  bindSettingsUI(settings: RPSettings, callbacks?: SettingsCallbacks): void;
  openSettings(): void;
  closeSettings(): void;
}

interface Window {
  RP: RPNamespace;
  RIDDLE_PLUS_CONFIG?: Partial<RPSettings>;
  queryLocalFonts?: () => Promise<Array<{ family: string }>>;
}

declare var RP: RPNamespace;
