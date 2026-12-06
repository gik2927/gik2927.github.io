"use client";

import { useEffect, useRef } from "react";

type CausticsArea =
  | {
      kind: "fade";
      fadeIn: number;
      fade: number;
      edgeFade?: number | [number, number];
    }
  | {
      kind: "focus";
      x: number;
      y: number;
      rx: number;
      ry: number;
      power?: number;
    };

export type CausticsLayer = {
  color: string;
  frequency: [number, number];
  octaves: number;
  threshold: number;
  seed: number;
  speed: number;
  warp: number;
  core: number;
  falloff: number;
  area: CausticsArea;
  bend?: { x: number; amount: number };
  topDetail?: { scale: number; depth: number };
  exclude?: { x: number; y: number; rx: number; ry: number };
};

export type BubbleOptions = {
  count: number;
  size: [number, number];
  speed: [number, number];
  sway: number;
  morph: number;
  lift: [number, number, number];
  startY: [number, number];
  axis: number;
  spread: [number, number];
  vanishY: number;
};

type Props = {
  layers: CausticsLayer[];
  bubbles?: BubbleOptions;
  className?: string;
};

const MAX_LAYERS = 4;
const MAX_BUBBLES = 32;
const REFERENCE_HEIGHT = 1080;
const MAX_DPR = 1;
const FRAME_INTERVAL = 1000 / 30;
const NOISE_CONTRAST = 2.2;
const EXCLUDE_EDGE = 0.7;
const BUBBLE_EXTENT = 1.8;

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform float uScale;
uniform int uCount;
uniform vec3 uColor[${MAX_LAYERS}];
uniform vec4 uNoise[${MAX_LAYERS}];
uniform vec4 uMotion[${MAX_LAYERS}];
uniform vec4 uArea[${MAX_LAYERS}];
uniform vec3 uShape[${MAX_LAYERS}];
uniform vec2 uBend[${MAX_LAYERS}];
uniform vec4 uExclude[${MAX_LAYERS}];
uniform vec2 uTopDetail[${MAX_LAYERS}];
uniform float uMaxY;
uniform int uBubbleCount;
uniform vec4 uBubbleSize;
uniform vec4 uBubbleMotion;
uniform vec4 uBubbleArea;
uniform vec2 uBubbleSpread;
uniform vec3 uBubbleLift;
uniform float uBubbleMaxY;

out vec4 outColor;

vec3 hash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)),
           dot(p, vec3(269.5, 183.3, 246.1)),
           dot(p, vec3(113.5, 271.9, 124.6)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float gnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  float n000 = dot(hash3(i), f);
  float n100 = dot(hash3(i + vec3(1, 0, 0)), f - vec3(1, 0, 0));
  float n010 = dot(hash3(i + vec3(0, 1, 0)), f - vec3(0, 1, 0));
  float n110 = dot(hash3(i + vec3(1, 1, 0)), f - vec3(1, 1, 0));
  float n001 = dot(hash3(i + vec3(0, 0, 1)), f - vec3(0, 0, 1));
  float n101 = dot(hash3(i + vec3(1, 0, 1)), f - vec3(1, 0, 1));
  float n011 = dot(hash3(i + vec3(0, 1, 1)), f - vec3(0, 1, 1));
  float n111 = dot(hash3(i + vec3(1, 1, 1)), f - vec3(1, 1, 1));
  return mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
             mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z);
}

float fbm(vec3 p, float octaves) {
  float sum = 0.0;
  float amp = 0.5;
  float norm = 0.0;
  for (int i = 0; i < 4; i++) {
    if (float(i) >= octaves) break;
    sum += amp * gnoise(p);
    norm += amp;
    p = vec3(p.xy * 2.0, p.z * 1.5);
    amp *= 0.5;
  }
  return sum / norm;
}

float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453123); }

float bubbleAlpha(int i, vec2 q) {
  float fi = float(i);
  float viewH = uRes.y / uScale;
  float speed = mix(uBubbleSize.z, uBubbleSize.w, hash1(fi + 0.3));
  float endY = uBubbleMotion.z * viewH;
  float startY = mix(uBubbleArea.x, uBubbleArea.y, hash1(fi + 5.9)) * viewH;
  float travel = max(startY - endY, 1.0);
  float cyc = uTime * speed / travel + hash1(fi + 0.7);
  float k = floor(cyc);
  float prog = fract(cyc);
  float seed = fi * 13.7 + k * 7.31;

  float diam = mix(uBubbleSize.x, uBubbleSize.y, pow(hash1(seed + 1.1), 1.5));
  float r = 0.5 * diam * smoothstep(0.0, 0.12, prog) * (1.0 - smoothstep(0.8, 1.0, prog));
  if (r < 0.5) return 0.0;

  float viewW = uRes.x / uScale;
  float side = hash1(seed + 2.3) * 2.0 - 1.0;
  float halfW = mix(uBubbleSpread.x, uBubbleSpread.y, prog) * viewW;
  vec2 c = vec2(uBubbleArea.z * viewW + side * halfW, startY - prog * travel);
  c.x += uBubbleMotion.x * sin(uTime * (0.8 + hash1(seed + 3.7)) + seed);

  vec2 p = (q - c) / r;
  float d = length(p);
  if (d > ${BUBBLE_EXTENT}) return 0.0;

  float z = uTime * uBubbleMotion.y + seed;
  float shape = 1.0 - d + 0.75 * gnoise(vec3(p * 1.6, z));
  float hole = 0.18 - gnoise(vec3(p * 2.0 + 11.0, z * 1.3)) + 0.6 * d;
  float f = min(shape, hole);
  float aa = 1.2 / (r * uScale);
  return smoothstep(-aa, aa, f);
}

float layerAlpha(int i, vec2 q, vec2 uv) {
  vec4 nz = uNoise[i];
  vec4 mo = uMotion[i];
  vec4 ar = uArea[i];
  float z = uTime * mo.x + nz.w * 17.0;

  float dx = q.x - uBend[i].x * uRes.x / uScale;
  q.y += uBend[i].y * (sqrt(dx * dx + 40000.0) - 200.0);

  vec2 td = uTopDetail[i];
  if (td.y > 0.0) {
    float cx = (uShape[i].y > 0.5 ? ar.x : 0.5) * uRes.x / uScale;
    q.x = cx + (q.x - cx) * mix(td.x, 1.0, smoothstep(0.0, td.y, uv.y));
  }

  vec2 wq = q * nz.xy * 0.6;
  q += mo.y * vec2(gnoise(vec3(wq, z * 0.7 + 3.1)), gnoise(vec3(wq + 19.7, z * 0.7 + 7.3)));

  float n = fbm(vec3(q * nz.xy, z), nz.z) * ${NOISE_CONTRAST} + 0.5;

  float g;
  if (uShape[i].y < 0.5) {
    float rampIn = ar.x > 0.0 ? smoothstep(0.0, ar.x, uv.y) : 1.0;
    float plateau = max(ar.x, ar.y * mo.z);
    g = rampIn * (1.0 - smoothstep(plateau, ar.y, uv.y));
    if (ar.z > 0.0) g *= smoothstep(0.0, ar.z, uv.x);
    if (ar.w > 0.0) g *= smoothstep(0.0, ar.w, 1.0 - uv.x);
  } else {
    vec2 d = abs(uv - ar.xy) / ar.zw;
    float pw = uShape[i].z;
    float r = pow(pow(d.x, pw) + pow(d.y, pw), 1.0 / pw);
    g = 1.0 - smoothstep(mo.z, 1.0, r);
  }
  vec4 ex = uExclude[i];
  if (ex.z > 0.0) g *= smoothstep(${EXCLUDE_EDGE}, 1.0, length((uv - ex.xy) / ex.zw));

  float v = n + mo.w * (g - 1.0);
  float aa = fwidth(v) * 0.75 + 1e-4;
  return smoothstep(uShape[i].x - aa, uShape[i].x + aa, v);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = px / uRes;
  vec2 q = px / uScale;

  float b = 0.0;
  if (uv.y <= uBubbleMaxY) {
    for (int i = 0; i < ${MAX_BUBBLES}; i++) {
      if (i >= uBubbleCount) break;
      b = max(b, bubbleAlpha(i, q));
    }
  }
  vec4 acc = vec4(uBubbleLift * b, 0.0);

  float quadY = uRes.y - (floor(gl_FragCoord.y * 0.5) * 2.0 + 1.0);
  if (quadY / uRes.y <= uMaxY) {
    for (int i = 0; i < ${MAX_LAYERS}; i++) {
      if (i >= uCount) break;
      float a = layerAlpha(i, q, uv);
      acc = vec4(uColor[i] * a, a) + acc * (1.0 - a);
    }
  }
  outColor = acc;
}`;

function hexToRgb01(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) ?? "shader compile failed");
  }
  return s;
}

function createProgram(gl: WebGL2RenderingContext) {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog) ?? "program link failed");
  }
  return prog;
}

function maxY(layers: CausticsLayer[]) {
  return Math.min(
    1,
    Math.max(...layers.map((l) => (l.area.kind === "fade" ? l.area.fade : l.area.y + l.area.ry))) + 0.02,
  );
}

function bubbleMaxY(bo: BubbleOptions) {
  return bo.startY[1] + (bo.size[1] * BUBBLE_EXTENT) / REFERENCE_HEIGHT;
}

export default function WaterSurfaceGL({ layers, bubbles, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let disposed = false;
    let stop = () => {};

    const start = () => {
      const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
      if (!gl) return;

      let prog: WebGLProgram;
      try {
        prog = createProgram(gl);
      } catch (err) {
        console.warn("WaterSurfaceGL: WebGL 셰이더를 만들 수 없어 효과를 끕니다.", err);
        return;
      }
      gl.useProgram(prog);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "aPos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      const u = (name: string) => gl.getUniformLocation(prog, name);
      const uRes = u("uRes");
      const uTime = u("uTime");
      const uScale = u("uScale");

      const uploadSettings = () => {
        const ls = layers.slice(0, MAX_LAYERS);
        const pack = (f: (l: CausticsLayer) => number[], size: number) => {
          const out = new Float32Array(MAX_LAYERS * size);
          ls.forEach((l, i) => out.set(f(l), i * size));
          return out;
        };
        gl.uniform1i(u("uCount"), ls.length);
        gl.uniform3fv(u("uColor"), pack((l) => hexToRgb01(l.color), 3));
        gl.uniform4fv(u("uNoise"), pack((l) => [...l.frequency, l.octaves, l.seed], 4));
        gl.uniform4fv(u("uMotion"), pack((l) => [l.speed, l.warp, l.core, l.falloff], 4));
        gl.uniform4fv(
          u("uArea"),
          pack((l) => {
            if (l.area.kind === "focus") return [l.area.x, l.area.y, l.area.rx, l.area.ry];
            const e = l.area.edgeFade ?? 0;
            const [left, right] = typeof e === "number" ? [e, e] : e;
            return [l.area.fadeIn, l.area.fade, left, right];
          }, 4),
        );
        gl.uniform3fv(
          u("uShape"),
          pack((l) => [l.threshold, l.area.kind === "fade" ? 0 : 1, l.area.kind === "focus" ? (l.area.power ?? 2) : 2], 3),
        );
        gl.uniform2fv(u("uBend"), pack((l) => [l.bend?.x ?? 0, l.bend?.amount ?? 0], 2));
        gl.uniform2fv(u("uTopDetail"), pack((l) => (l.topDetail ? [l.topDetail.scale, l.topDetail.depth] : [1, 0]), 2));
        gl.uniform4fv(
          u("uExclude"),
          pack((l) => (l.exclude ? [l.exclude.x, l.exclude.y, l.exclude.rx, l.exclude.ry] : [0, 0, 0, 0]), 4),
        );
        gl.uniform1f(u("uMaxY"), maxY(ls));

        const bo = bubbles;
        gl.uniform1i(u("uBubbleCount"), bo ? Math.min(bo.count, MAX_BUBBLES) : 0);
        if (bo) {
          gl.uniform4f(u("uBubbleSize"), bo.size[0], bo.size[1], bo.speed[0], bo.speed[1]);
          gl.uniform4f(u("uBubbleMotion"), bo.sway, bo.morph, bo.vanishY, 0);
          gl.uniform4f(u("uBubbleArea"), bo.startY[0], bo.startY[1], bo.axis, 0);
          gl.uniform2f(u("uBubbleSpread"), bo.spread[0], bo.spread[1]);
          gl.uniform3f(u("uBubbleLift"), bo.lift[0] / 255, bo.lift[1] / 255, bo.lift[2] / 255);
          gl.uniform1f(u("uBubbleMaxY"), bubbleMaxY(bo));
        }
      };

      uploadSettings();

      const band = Math.min(1, Math.max(maxY(layers), bubbles ? bubbleMaxY(bubbles) : 0));
      gl.enable(gl.SCISSOR_TEST);

      let needsResize = true;
      let sized = false;
      const resize = () => {
        needsResize = false;
        const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
        const w = Math.round(canvas.clientWidth * dpr);
        const h = Math.round(canvas.clientHeight * dpr);
        if (sized && canvas.width === w && canvas.height === h) return;
        sized = true;
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
        const bandH = Math.min(h, Math.ceil(band * h) + 2);
        gl.scissor(0, h - bandH, w, bandH);
        gl.uniform2f(uRes, w, h);
        gl.uniform1f(uScale, h / REFERENCE_HEIGHT);
      };

      const t0 = performance.now();
      let last = -Infinity;
      const draw = (now: number) => {
        if (needsResize) resize();
        gl.uniform1f(uTime, (now - t0) / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        if (now - last < FRAME_INTERVAL) return;
        last = now;
        draw(now);
      };

      const redrawStill = () => {
        raf = 0;
        draw(t0);
      };
      const ro = new ResizeObserver(() => {
        needsResize = true;
        if (reduceMotion && !raf) raf = requestAnimationFrame(redrawStill);
      });
      ro.observe(canvas);
      if (reduceMotion) redrawStill();
      else raf = requestAnimationFrame(tick);

      stop = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        gl.deleteBuffer(buf);
        gl.deleteProgram(prog);
      };
    };

    const onLost = (e: Event) => {
      e.preventDefault();
      stop();
    };
    const onRestored = () => {
      if (!disposed) start();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    start();

    return () => {
      disposed = true;
      stop();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    };
  }, [layers, bubbles]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
