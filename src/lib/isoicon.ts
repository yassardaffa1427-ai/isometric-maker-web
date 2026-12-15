export type Plane = 'xy' | 'xz' | 'yz';

export interface BoxObject {
  type: 'box';
  at: [number, number, number];
  size: [number, number, number];
  r?: number;
}

export interface CylinderObject {
  type: 'cylinder';
  at: [number, number, number];
  radius: number;
  height: number;
}

export interface LineObject {
  type: 'line';
  plane: Plane;
  depth: number;
  points: [number, number][];
  fill?: boolean;
}

export interface PolyObject {
  type: 'poly';
  plane: Plane;
  depth: number;
  points: [number, number][];
  fill?: boolean;
}

export interface RectObject {
  type: 'rect';
  plane: Plane;
  depth: number;
  rect: [number, number, number, number];
  r?: number;
  fill?: boolean;
}

export interface CircleObject {
  type: 'circle';
  plane: Plane;
  depth: number;
  center: [number, number];
  radius: number;
  fill?: boolean;
}

export type IsoObject =
  | BoxObject
  | CylinderObject
  | LineObject
  | PolyObject
  | RectObject
  | CircleObject;

export interface RenderOptions {
  size: number;
  padding: number;
  stroke: string;
  bg: string;
  strokeWidth?: number;
}

type Point2D = [number, number];
type Point3D = [number, number, number];
type ShapeItem = { pts: Point2D[]; closed: boolean; filled: boolean };

const C = Math.cos((30 * Math.PI) / 180);
const S = 0.5;

const SAFE_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function sanitizeColor(value: string, fallback: string): string {
  return SAFE_COLOR_RE.test(value.trim()) ? value.trim() : fallback;
}

function proj(x: number, y: number, z: number): Point2D {
  return [(x - y) * C, (x + y) * S - z];
}

function rrect(
  u: number,
  v: number,
  w: number,
  h: number,
  r: number,
  n = 6
): Point2D[] {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  if (rad === 0) {
    return [
      [u, v],
      [u + w, v],
      [u + w, v + h],
      [u, v + h],
    ];
  }
  const pts: Point2D[] = [];
  const corners: [number, number, number][] = [
    [u + w - rad, v + h - rad, 0],
    [u + rad, v + h - rad, 90],
    [u + rad, v + rad, 180],
    [u + w - rad, v + rad, 270],
  ];
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= n; i++) {
      const a = ((a0 + (90 * i) / n) * Math.PI) / 180;
      pts.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
    }
  }
  return pts;
}

function circlePts(u: number, v: number, r: number, n = 48): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    pts.push([u + r * Math.cos(a), v + r * Math.sin(a)]);
  }
  return pts;
}

function to3d(plane: Plane, u: number, v: number, d: number): Point3D {
  if (plane === 'xy') return [u, v, d];
  if (plane === 'xz') return [u, d, v];
  return [d, u, v];
}

function hull(rawPts: Point2D[]): Point2D[] {
  const seen = new Map<string, Point2D>();
  for (const [x, y] of rawPts) {
    const rx = Math.round(x * 10000) / 10000;
    const ry = Math.round(y * 10000) / 10000;
    seen.set(`${rx},${ry}`, [rx, ry]);
  }
  const pts = Array.from(seen.values()).sort((a, b) =>
    a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]
  );
  if (pts.length <= 2) return pts;

  const half = (seq: Point2D[]): Point2D[] => {
    const out: Point2D[] = [];
    for (const p of seq) {
      while (out.length > 1) {
        const o1 = out[out.length - 1];
        const o2 = out[out.length - 2];
        const cross =
          (o1[0] - o2[0]) * (p[1] - o2[1]) - (o1[1] - o2[1]) * (p[0] - o2[0]);
        if (cross <= 0) {
          out.pop();
        } else {
          break;
        }
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };

  return [...half(pts), ...half([...pts].reverse())];
}

function shapes(obj: IsoObject): ShapeItem[] {
  if (obj.type === 'box' || obj.type === 'cylinder') {
    const [x, y, z] = obj.at;
    let face: Point2D[];
    let base: number;
    let depth: number;
    let r: number;

    if (obj.type === 'box') {
      const [w, d, h] = obj.size;
      r = obj.r ?? 0;
      face = rrect(x, y, w, d, r);
      base = z;
      depth = h;
    } else {
      r = 1e9;
      face = circlePts(x, y, obj.radius);
      base = z;
      depth = obj.height;
    }

    const top = face.map(([u, v]) => proj(...to3d('xy', u, v, base + depth)));
    const bot = face.map(([u, v]) => proj(...to3d('xy', u, v, base)));
    const out: ShapeItem[] = [
      { pts: hull([...top, ...bot]), closed: true, filled: true },
      { pts: top, closed: true, filled: true },
    ];

    if (obj.type === 'box' && r <= 1) {
      const [w, d, h] = obj.size;
      const e = r * (1 - Math.cos(Math.PI / 4));
      out.push({
        pts: [
          proj(x + w - e, y + d - e, z),
          proj(x + w - e, y + d - e, z + h),
        ],
        closed: false,
        filled: false,
      });
    }
    return out;
  }

  const plane = obj.plane;
  const d = obj.depth;
  let uv: Point2D[] = [];
  let closed = false;

  if (obj.type === 'line') {
    uv = obj.points;
    closed = false;
  } else if (obj.type === 'poly') {
    uv = obj.points;
    closed = true;
  } else if (obj.type === 'rect') {
    const [u, v, w, h] = obj.rect;
    uv = rrect(u, v, w, h, obj.r ?? 0);
    closed = true;
  } else if (obj.type === 'circle') {
    uv = circlePts(obj.center[0], obj.center[1], obj.radius);
    closed = true;
  } else {
    return [];
  }

  return [
    {
      pts: uv.map(([u, v]) => proj(...to3d(plane, u, v, d))),
      closed,
      filled: Boolean(obj.fill),
    },
  ];
}

export function renderIsometricSvg(
  objects: IsoObject[],
  options: RenderOptions
): string {
  const size = Math.max(12, Math.round(options.size || 64));
  const strokeWidth = options.strokeWidth ?? 1;
  const strokeColor = sanitizeColor(options.stroke, '#6B6B70');
  const bgColor = sanitizeColor(options.bg, '#FFFFFF');
  const rawPad = Number.isFinite(options.padding) ? Math.max(0, options.padding) : 4;
  // Ensure inner drawing box stays positive even when user sets large padding relative to size
  const effectivePad = Math.min(rawPad, size * 0.42);

  const items: ShapeItem[] = [];
  for (const obj of objects) {
    try {
      items.push(...shapes(obj));
    } catch {
      // Skip malformed individual primitives defensively
    }
  }

  if (items.length === 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none"></svg>`;
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const item of items) {
    for (const [x, y] of item.pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  const span = Math.max(maxX - minX, maxY - minY, 0.001);
  const avail = Math.max(2, size - 2 * effectivePad);
  const k = avail / span;
  const ox = (size - (maxX + minX) * k) / 2;
  const oy = (size - (maxY + minY) * k) / 2;

  const paths = items.map(({ pts, closed, filled }) => {
    const d =
      'M' +
      pts
        .map(([x, y]) => `${(x * k + ox).toFixed(2)} ${(y * k + oy).toFixed(2)}`)
        .join(' L') +
      (closed ? ' Z' : '');
    const fillAttr = filled ? ` fill="${bgColor}"` : '';
    return `  <path d="${d}"${fillAttr}/>`;
  });

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">`,
    ...paths,
    `</svg>`,
  ].join('\n');
}

export function renderStickerSvg(
  objects: IsoObject[],
  options: RenderOptions
): string {
  const size = 512;
  const strokeColor = sanitizeColor(options.stroke, '#6B6B70');
  const bgColor = sanitizeColor(options.bg, '#FFFFFF');
  const strokeWidth = Math.max(4, Math.round(size * 0.011));
  const stickerBorderWidth = Math.round(size * 0.095);
  const effectivePad = Math.round(size * 0.14);

  const items: ShapeItem[] = [];
  for (const obj of objects) {
    try {
      items.push(...shapes(obj));
    } catch {
      // Skip malformed individual primitives defensively
    }
  }

  if (items.length === 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none"></svg>`;
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const item of items) {
    for (const [x, y] of item.pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  const span = Math.max(maxX - minX, maxY - minY, 0.001);
  const avail = Math.max(2, size - 2 * effectivePad);
  const k = avail / span;
  const ox = (size - (maxX + minX) * k) / 2;
  const oy = (size - (maxY + minY) * k) / 2;

  const pathDs = items.map(({ pts, closed, filled }) => ({
    d:
      'M' +
      pts
        .map(([x, y]) => `${(x * k + ox).toFixed(2)} ${(y * k + oy).toFixed(2)}`)
        .join(' L') +
      (closed ? ' Z' : ''),
    filled,
  }));

  const outlineBack = pathDs
    .map(
      ({ d }) =>
        `    <path d="${d}" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="${stickerBorderWidth}" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join('\n');

  const foreground = pathDs
    .map(
      ({ d, filled }) =>
        `    <path d="${d}"${filled ? ` fill="${bgColor}"` : ''} stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join('\n');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none">`,
    `  <defs>`,
    `    <filter id="sticker-shadow" x="-15%" y="-15%" width="130%" height="130%">`,
    `      <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000000" flood-opacity="0.18"/>`,
    `    </filter>`,
    `  </defs>`,
    `  <g filter="url(#sticker-shadow)">`,
    outlineBack,
    `  </g>`,
    `  <g>`,
    foreground,
    `  </g>`,
    `</svg>`,
  ].join('\n');
}

export function svgToJsx(svg: string, componentName = 'IsometricIcon'): string {
  const safeName =
    componentName
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join('') || 'IsometricIcon';

  const jsxSvg = svg
    .replace(/stroke-width=/g, 'strokeWidth=')
    .replace(/stroke-linecap=/g, 'strokeLinecap=')
    .replace(/stroke-linejoin=/g, 'strokeLinejoin=')
    .replace(/<svg /, '<svg {...props} ');

  return `export function ${safeName}(props: React.SVGProps<SVGSVGElement>) {\n  return (\n    ${jsxSvg.replace(/\n/g, '\n    ')}\n  );\n}`;
}
