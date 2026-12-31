'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { WebsiteTemplateProps } from '../types';
import { cleanText } from '../shared/useWeddingTemplateData';
import { RAM_MANDIR_BASE_HTML } from './ram-mandir-dom';

const GALLERY_PLACEHOLDERS = [
    {
        src: '/website-templates/ram-mandir/couple-1.jpg',
        caption: 'THE ROYAL UNION',
    },
    {
        src: '/website-templates/ram-mandir/couple-2.jpg',
        caption: 'SACRED VOWS',
    },
    {
        src: '/website-templates/ram-mandir/72XoQPUGMzuAK0nUiljwSxGw2HA.jpg',
        caption: 'THE GROOM',
    },
    {
        src: '/website-templates/ram-mandir/fXdVaVM1Iocp7HSsFNQd7A9zHrw.webp',
        caption: 'FOREVER BEGINS',
    },
    {
        src: '/website-templates/ram-mandir/gallery-1.jpg',
        caption: 'HALDI & BLESSINGS',
    },
    {
        src: '/website-templates/ram-mandir/gallery-2.jpg',
        caption: 'CELEBRATION OF LOVE',
    },
];

interface LocationOption {
    buttonLabel: string;
    coordinates: string;
    overlayLabel: string;
    addressHeader: string;
    addressSubtext: string;
    zoom: number;
}

const DEFAULT_LOCATIONS: LocationOption[] = [
    {
        buttonLabel: 'Location 1',
        coordinates: '19.2183, 72.9781',
        overlayLabel: 'Nearby Location',
        addressHeader: 'Venue Name',
        addressSubtext: 'M10 geomatrix silver crest kamote · 9819200906',
        zoom: 14,
    },
    {
        buttonLabel: 'Location 2',
        coordinates: '19.0760, 72.8777',
        overlayLabel: 'Nearby Location',
        addressHeader: 'Grand Imperial Mandapam',
        addressSubtext: 'Royal Heritage Lawns, Pune, Maharashtra',
        zoom: 14,
    },
    {
        buttonLabel: 'Location',
        coordinates: '18.5204, 73.8567',
        overlayLabel: 'Nearby Location',
        addressHeader: 'Shubh Vivah Pavilion',
        addressSubtext: 'Palace Courtyard, Pune, Maharashtra',
        zoom: 14,
    },
];

/**
 * Computes the final resting CSS transform from a Framer SSR initial transform.
 */
function computeRestingTransform(name: string, transformStr: string): string {
    if (!transformStr || transformStr === 'none') return 'none';
    let t = transformStr;

    // 1. Strip pixel translations (translateX(60px), translateY(688px), etc.) while preserving -50% centering
    t = t.replace(/translate[XY]?\(\s*-?\d+(?:\.\d+)?px\s*\)/g, '');

    // 2. Strip rotations (except 180deg on Ornament Bottom) and skews
    t = t.replace(/rotate\(\s*(?!180deg)-?\d+(?:\.\d+)?deg\s*\)/g, '');
    t = t.replace(/skew[XY]\([^)]*\)/g, '');

    // 3. Normalize entrance scale multipliers
    t = t.replace(/scale\(\s*(\d+(?:\.\d+)?)\s*\)/g, (_, numStr) => {
        const s = parseFloat(numStr);
        if (
            [
                'Bells Frame',
                'Sun',
                'Meet the Couple Heading',
                'Mandala Decoration L',
                'Mandala Decoration R',
                'Photo Gallery',
                '(span/inner)',
            ].includes(name)
        ) {
            return '';
        }
        const div94 = Math.round((s / 0.94) * 100) / 100;
        if (
            [1, 0.5, 2.1, 1.7, 0.9, 1.2, 1.3, 1.1].includes(div94) &&
            Math.abs(s - div94 * 0.94) < 0.005
        ) {
            return div94 === 1 ? '' : `scale(${div94})`;
        }
        return s === 1 ? '' : `scale(${s})`;
    });

    t = t.replace(/\s+/g, ' ').trim();
    return t || 'none';
}

/**
 * WebGL2 Waving Flag engine (exact shader & parameters from rammandir.framer.website)
 * with graceful 2D Canvas wave fallback.
 */
function initWavingFlagCanvas(canvas: HTMLCanvasElement, flagImgSrc: string): () => void {
    let disposed = false;
    let rafId = 0;

    const gl = canvas.getContext('webgl2', {
        antialias: true,
        alpha: true,
        premultipliedAlpha: true,
    });

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = flagImgSrc;

    if (!gl) {
        // 2D Canvas waving flag fallback
        const ctx = canvas.getContext('2d');
        const start = performance.now();
        const render2D = () => {
            if (disposed || !ctx) return;
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = Math.max(1, Math.floor(rect.width * dpr));
            const h = Math.max(1, Math.floor(rect.height * dpr));
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
            }
            ctx.clearRect(0, 0, w, h);
            if (img.complete && img.naturalWidth > 0) {
                const t = (performance.now() - start) * 0.003;
                const slices = 32;
                const sliceW = w / slices;
                const srcSliceW = img.naturalWidth / slices;
                for (let i = 0; i < slices; i++) {
                    const u = i / slices;
                    const waveY = Math.sin(u * 8 - t * 2.4) * (h * 0.045 * u);
                    ctx.drawImage(
                        img,
                        i * srcSliceW,
                        0,
                        srcSliceW,
                        img.naturalHeight,
                        i * sliceW,
                        h * 0.08 + waveY,
                        sliceW + 1,
                        h * 0.84
                    );
                }
            }
            rafId = requestAnimationFrame(render2D);
        };
        rafId = requestAnimationFrame(render2D);
        return () => {
            disposed = true;
            cancelAnimationFrame(rafId);
        };
    }

    const vsSource = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
layout(location=1) in vec2 aUV;
uniform float uTime;
uniform float uCanvasAspect;
uniform float uPlaneAspect;
uniform float uAmbientAmp;
uniform float uSpeed;
out vec2 vUV;
out vec3 vNormal;
out vec3 vPos;
out vec3 vTangent;

void main() {
    float u = aUV.x;
    float v = aUV.y;
    float t = uTime * uSpeed;

    float c1 = cos(10.0*u + 2.3*t + 1.5*v);
    float c2 = cos(16.0*u - 3.1*t + 0.8*v);
    float c3 = cos(22.0*u + 12.0*v + 1.7*t);

    float s1 = sin(10.0*u + 2.3*t + 1.5*v);
    float s2 = sin(16.0*u - 3.1*t + 0.8*v);
    float s3 = sin(22.0*u + 12.0*v + 1.7*t);

    float ambient = uAmbientAmp * (0.55*s1 + 0.30*s2 + 0.15*s3);
    float dhdu = uAmbientAmp * (0.55*10.0*c1 + 0.30*16.0*c2 + 0.15*22.0*c3);
    float dhdv = uAmbientAmp * (0.55*1.5*c1 + 0.30*0.8*c2 + 0.15*12.0*c3);

    float s = 2.0 * v - 1.0;
    float absS = abs(s);
    float uPow = pow(u, 1.2);
    float edgeTerm = pow(absS, 1.7);
    float edgeMix = 0.2 + 0.8 * edgeTerm;
    float envelope = uPow * edgeMix;

    float latWaveX = 0.65 * s1 + 0.25 * s2 + 0.10 * s3;
    float latWaveY = 0.45 * c1 - 0.35 * c2 + 0.20 * s3;
    float motionGain = clamp(0.30 + uAmbientAmp * 4.2, 0.2, 1.2);
    float xOff = (0.06 * uPlaneAspect) * envelope * motionGain * latWaveX;
    float yOff = 0.05 * envelope * motionGain * latWaveY;

    vec3 p = vec3((u - 0.5) * uPlaneAspect + xOff, (v - 0.5) + yOff, ambient);
    vec3 dpdu = vec3(uPlaneAspect, 0.0, dhdu);
    vec3 dpdv = vec3(0.0, 1.0, dhdv);
    vec3 n = normalize(cross(dpdu, dpdv));
    vec3 tng = normalize(dpdu);

    float margin = 0.88;
    float k = (uCanvasAspect > uPlaneAspect ? 2.0 : (2.0 * uCanvasAspect / uPlaneAspect)) * margin;
    vec2 clip = vec2(p.x * k / uCanvasAspect, p.y * k);

    gl_Position = vec4(clip, ambient * 0.26, 1.0);
    vUV = aUV;
    vNormal = n;
    vPos = p;
    vTangent = tng;
}`;

    const fsSource = `#version 300 es
precision highp float;
in vec2 vUV;
in vec3 vNormal;
in vec3 vPos;
in vec3 vTangent;
uniform sampler2D uTex;
uniform float uWeave;
uniform float uSheen;
uniform float uBrightness;
uniform float uShading;
out vec4 outColor;

void main() {
    vec4 tex = texture(uTex, vUV);
    float tx = sin(vUV.x * 1200.0);
    float ty = sin(vUV.y * 900.0);
    float weave = 0.5 + 0.5 * tx * ty;
    float fiber = mix(1.0, 0.90 + 0.10 * weave, uWeave);

    vec3 N = normalize(vNormal);
    vec3 L = normalize(vec3(-0.45, 0.55, 0.72));
    vec3 V = normalize(vec3(0.0, 0.0, 1.6) - vPos);
    vec3 H = normalize(L + V);

    float ndl = max(dot(N, L), 0.0);
    float ao = 1.0 - clamp((1.0 - N.z) * 0.32, 0.0, 0.32);

    float nh = max(dot(N, H), 0.0);
    float th = max(abs(dot(normalize(vTangent), H)), 0.0);
    float anis = mix(1.0, pow(th, 0.5), uSheen);
    float spec = pow(nh, mix(24.0, 70.0, uSheen)) * anis * uSheen;

    vec3 base = tex.rgb * fiber;
    float shade = mix(1.0, (0.20 + 0.80 * ndl) * ao, uShading);
    vec3 lit = (base * shade + vec3(spec)) * uBrightness;
    outColor = vec4(lit * tex.a, tex.a);
}`;

    const compileShader = (type: number, source: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return () => {};
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);

    const cols = 64;
    const rows = 42;
    const vertices: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let y = 0; y <= rows; y++) {
        const v = y / rows;
        for (let x = 0; x <= cols; x++) {
            const u = x / cols;
            vertices.push(u - 0.5, v - 0.5);
            uvs.push(u, v);
        }
    }
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            const i0 = y * (cols + 1) + x;
            const i1 = i0 + 1;
            const i2 = i0 + (cols + 1);
            const i3 = i2 + 1;
            indices.push(i0, i1, i2, i1, i3, i2);
        }
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    gl.bindVertexArray(null);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([235, 110, 35, 255])
    );

    img.onload = () => {
        if (disposed) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.bindTexture(gl.TEXTURE_2D, null);
    };

    const uTimeLoc = gl.getUniformLocation(prog, 'uTime');
    const uCanvasAspectLoc = gl.getUniformLocation(prog, 'uCanvasAspect');
    const uPlaneAspectLoc = gl.getUniformLocation(prog, 'uPlaneAspect');
    const uAmbientAmpLoc = gl.getUniformLocation(prog, 'uAmbientAmp');
    const uSpeedLoc = gl.getUniformLocation(prog, 'uSpeed');
    const uWeaveLoc = gl.getUniformLocation(prog, 'uWeave');
    const uSheenLoc = gl.getUniformLocation(prog, 'uSheen');
    const uBrightnessLoc = gl.getUniformLocation(prog, 'uBrightness');
    const uShadingLoc = gl.getUniformLocation(prog, 'uShading');
    const uTexLoc = gl.getUniformLocation(prog, 'uTex');

    const startTime = performance.now();

    const render = () => {
        if (disposed) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
            const w = Math.max(1, Math.floor(rect.width * dpr));
            const h = Math.max(1, Math.floor(rect.height * dpr));
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
            }
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.enable(gl.DEPTH_TEST);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

            gl.useProgram(prog);
            gl.bindVertexArray(vao);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, tex);

            const elapsed = (performance.now() - startTime) * 0.001;
            gl.uniform1i(uTexLoc, 0);
            gl.uniform1f(uTimeLoc, elapsed);
            gl.uniform1f(uCanvasAspectLoc, canvas.width / Math.max(1, canvas.height));
            gl.uniform1f(uPlaneAspectLoc, 1.5);
            gl.uniform1f(uAmbientAmpLoc, 0.12); // windStrength 2 * 0.06
            gl.uniform1f(uSpeedLoc, 3.0);
            gl.uniform1f(uWeaveLoc, 1.0);
            gl.uniform1f(uSheenLoc, 1.0);
            gl.uniform1f(uBrightnessLoc, 1.21);
            gl.uniform1f(uShadingLoc, 0.51);

            gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
        }
        rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
    };
}

/**
 * 3D Boids Flocking Birds simulation in the sky (exact algorithm & bird geometry from rammandir.framer.website)
 */
function initFlockingBirds(container: HTMLElement): () => void {
    let disposed = false;
    let rafId = 0;

    const targetDiv = (container.querySelector('div') as HTMLElement) || container;
    targetDiv.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.pointerEvents = 'none';
    targetDiv.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};

    const birdCount = 20;
    const maxSpeed = 3;
    const cohesion = 0.85;
    const birds = Array.from({ length: birdCount }, () => ({
        x: (Math.random() - 0.5) * 320,
        y: (Math.random() - 0.5) * 180,
        z: (Math.random() - 0.5) * 260,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        vz: (Math.random() - 0.5) * 2,
        phase: Math.random() * Math.PI * 2,
    }));

    let mouseX = 0;
    let mouseY = 0;
    const onMove = (e: MouseEvent) => {
        const r = container.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
        const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
        mouseX = nx * 180;
        mouseY = ny * 120;
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    let lastTime = performance.now();

    const step = (now: number) => {
        if (disposed) return;
        const dt = Math.min((now - lastTime) * 0.001, 0.1);
        lastTime = now;
        const elapsed = now * 0.001;

        const rect = container.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = Math.floor(rect.width * dpr);
            const h = Math.floor(rect.height * dpr);
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
            }
            ctx.clearRect(0, 0, w, h);

            for (let i = 0; i < birdCount; i++) {
                const b = birds[i];
                let ax = 0,
                    ay = 0,
                    az = 0;
                let cx = 0,
                    cy = 0,
                    cz = 0;
                let vxSum = 0,
                    vySum = 0,
                    vzSum = 0;
                let sx = 0,
                    sy = 0,
                    sz = 0;
                let neighbors = 0;

                for (let j = 0; j < birdCount; j++) {
                    if (i === j) continue;
                    const o = birds[j];
                    const dx = o.x - b.x;
                    const dy = o.y - b.y;
                    const dz = o.z - b.z;
                    const distSq = dx * dx + dy * dy + dz * dz;
                    if (distSq < 6400) {
                        cx += o.x;
                        cy += o.y;
                        cz += o.z;
                        vxSum += o.vx;
                        vySum += o.vy;
                        vzSum += o.vz;
                        neighbors++;
                        if (distSq < 625 && distSq > 0.01) {
                            const inv = 1 / Math.sqrt(distSq);
                            sx -= dx * inv;
                            sy -= dy * inv;
                            sz -= dz * inv;
                        }
                    }
                }

                if (neighbors > 0) {
                    cx = cx / neighbors - b.x;
                    cy = cy / neighbors - b.y;
                    cz = cz / neighbors - b.z;
                    const cLen = Math.hypot(cx, cy, cz) || 1;
                    ax += (cx / cLen) * cohesion;
                    ay += (cy / cLen) * cohesion;
                    az += (cz / cLen) * cohesion;

                    const vLen = Math.hypot(vxSum, vySum, vzSum) || 1;
                    ax += (vxSum / vLen) * 0.5;
                    ay += (vySum / vLen) * 0.5;
                    az += (vzSum / vLen) * 0.5;

                    const sLen = Math.hypot(sx, sy, sz) || 1;
                    ax += (sx / sLen) * 1.5;
                    ay += (sy / sLen) * 1.5;
                    az += (sz / sLen) * 1.5;
                }

                // Subtle attraction toward target center
                const tx = mouseX - b.x;
                const ty = mouseY - b.y;
                const tz = -b.z;
                const tLen = Math.hypot(tx, ty, tz) || 1;
                ax += (tx / tLen) * (cohesion * 0.7);
                ay += (ty / tLen) * (cohesion * 0.7);
                az += (tz / tLen) * (cohesion * 0.7);

                if (Math.abs(b.x) > 210) ax -= Math.sign(b.x) * 2;
                if (Math.abs(b.y) > 140) ay -= Math.sign(b.y) * 2;
                if (Math.abs(b.z) > 210) az -= Math.sign(b.z) * 2;

                b.vx += ax * dt * 5;
                b.vy += ay * dt * 5;
                b.vz += az * dt * 5;

                const speed = Math.hypot(b.vx, b.vy, b.vz) || 1;
                if (speed > maxSpeed) {
                    b.vx = (b.vx / speed) * maxSpeed;
                    b.vy = (b.vy / speed) * maxSpeed;
                    b.vz = (b.vz / speed) * maxSpeed;
                }

                b.x += b.vx * dt * 40;
                b.y += b.vy * dt * 40;
                b.z += b.vz * dt * 40;

                // Perspective projection (camera at z = 350, fov = 60 deg)
                const camDist = 350 - b.z;
                if (camDist > 20) {
                    const fovScale = h / (2 * Math.tan((60 * Math.PI) / 360));
                    const proj = fovScale / camDist;
                    const px = w * 0.5 + b.x * proj;
                    const py = h * 0.5 - b.y * proj;
                    const size = Math.max(2.2, 3.4 * proj);
                    const flap = Math.sin(elapsed * speed * 4 + b.phase) * size * 0.75;
                    const angle = Math.atan2(-b.vy, b.vx);

                    ctx.save();
                    ctx.translate(px, py);
                    ctx.rotate(angle * 0.25);
                    ctx.strokeStyle = 'rgb(36, 0, 0)';
                    ctx.fillStyle = 'rgb(36, 0, 0)';
                    ctx.lineWidth = Math.max(1.2, size * 0.32);
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(-size * 1.4, -flap);
                    ctx.quadraticCurveTo(-size * 0.45, -flap * 0.3 - size * 0.3, 0, 0);
                    ctx.quadraticCurveTo(size * 0.45, -flap * 0.3 - size * 0.3, size * 1.4, -flap);
                    ctx.stroke();
                    ctx.restore();
                }
            }
        }
        rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener('mousemove', onMove);
    };
}

export default function RamMandirTemplate({ wedding, isPreview = false }: WebsiteTemplateProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const [lightboxImg, setLightboxImg] = useState<{ src: string; caption: string } | null>(null);

    // Customize HTML if a real customer entered custom names/parents
    const customizedHtml = useMemo(() => {
        let html = RAM_MANDIR_BASE_HTML;
        const isSamplePreview =
            !wedding?.id ||
            wedding.id === 'preview' ||
            wedding.id === 'demo-preview' ||
            (wedding.groomName === 'Aarav' && wedding.brideName === 'Ananya');

        if (!isSamplePreview) {
            const groom = cleanText(wedding.groomName) || 'Akash';
            const bride = cleanText(wedding.brideName) || 'Drashti';
            const groomP = cleanText(wedding.groomParents);
            const brideP = cleanText(wedding.brideParents);

            html = html.replace(/>Akash</g, `>${groom}<`);
            html = html.replace(/>Drashti</g, `>${bride}<`);
            if (groomP) {
                html = html.replace(
                    /Shri\. Rajmani Pathak &amp; Smt\. Ambika Pathak/,
                    groomP
                );
            }
            if (brideP) {
                html = html.replace(
                    /Shri\. Rajmani Pathak &amp; Smt\. Ambika Pathak/g,
                    brideP
                );
            }
        }
        return html;
    }, [wedding]);

    useEffect(() => {
        const container = rootRef.current;
        if (!container) return;

        const cleanups: Array<() => void> = [];

        // =========================================================================
        // 1. HERO ENTRANCE & SCROLL INTERSECTION OBSERVER ANIMATIONS
        // =========================================================================
        const heroImmediateNames = new Set([
            'Bells Frame',
            'Hanging Bell 1',
            'Hanging Bell 2',
            'Hanging Bell 3',
            'Hanging Bell 4',
            'Hanging Bell 5',
            'Hanging Bell 6',
            'Temple',
            'Mountain',
            'Cloud',
            'Sun',
            'Corner Decoration',
            'Waving Flag',
            'Hero Title — Drashti',
            'Hero Title — and',
            'Hero Title — Akash',
        ]);

        const heroTransitions: Record<string, string> = {
            'Bells Frame': 'transform 2.2s cubic-bezier(0.16, 1, 0.3, 1) 0.1s, opacity 1.2s ease 0.1s',
            'Hanging Bell 1': 'opacity 1.6s ease 0.7s',
            'Hanging Bell 2': 'opacity 1.6s ease 0.75s',
            'Hanging Bell 3': 'opacity 1.6s ease 0.85s',
            'Hanging Bell 4': 'opacity 1.6s ease 0.9s',
            'Hanging Bell 5': 'opacity 1.6s ease 1.15s',
            'Hanging Bell 6': 'opacity 1.6s ease 1.25s',
            Temple: 'transform 1.8s cubic-bezier(0.16, 1, 0.3, 1) 0.05s, opacity 1.2s ease',
            Mountain: 'transform 2.0s cubic-bezier(0.16, 1, 0.3, 1) 0.2s, opacity 1.2s ease',
            Cloud: 'transform 3.2s cubic-bezier(0.22, 1, 0.36, 1) 0.3s, opacity 1.2s ease',
            Sun: 'transform 2.7s cubic-bezier(0.22, 1, 0.36, 1) 0.5s, opacity 1.2s ease',
            'Corner Decoration':
                'transform 2.4s cubic-bezier(0.16, 1, 0.3, 1) 0.7s, opacity 2.2s ease 0.7s',
            'Waving Flag':
                'transform 2.4s cubic-bezier(0.16, 1, 0.3, 1) 0.7s, opacity 2.2s ease 0.7s',
            'Hero Title — Akash':
                'transform 3.2s cubic-bezier(0.16, 1, 0.3, 1) 0.8s, opacity 1.5s ease 0.8s',
            'Hero Title — and':
                'transform 3.4s cubic-bezier(0.16, 1, 0.3, 1) 0.9s, opacity 1.5s ease 0.9s',
            'Hero Title — Drashti':
                'transform 3.2s cubic-bezier(0.16, 1, 0.3, 1) 0.85s, opacity 1.5s ease 0.85s',
        };

        const revealElement = (el: HTMLElement) => {
            if (el.dataset.rmRevealed === '1') return;
            el.dataset.rmRevealed = '1';
            const name = el.getAttribute('data-framer-name') || '(span/inner)';
            const initialTr = el.style.transform || 'none';
            const restingTr = computeRestingTransform(name, initialTr);

            const transition =
                heroTransitions[name] ||
                'opacity 0.95s cubic-bezier(0.16, 1, 0.3, 1), transform 1.05s cubic-bezier(0.16, 1, 0.3, 1), filter 0.85s ease';
            el.style.transition = transition;
            el.style.opacity = '1';
            if (el.style.filter && el.style.filter.includes('blur')) {
                el.style.filter = 'blur(0px)';
            }
            el.style.transform = restingTr;

            // Also reveal any word-tokenized blurred spans inside this element
            const wordSpans = el.querySelectorAll<HTMLElement>('span[style*="blur("]');
            wordSpans.forEach((sp, idx) => {
                sp.style.transition = `opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1) ${idx * 0.06}s, transform 0.85s cubic-bezier(0.16, 1, 0.3, 1) ${idx * 0.06}s, filter 0.8s ease ${idx * 0.06}s`;
                sp.style.opacity = '1';
                sp.style.filter = 'blur(0px)';
                sp.style.transform = 'none';
            });
        };

        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const target = entry.target as HTMLElement;
                        revealElement(target);
                        io.unobserve(target);
                    }
                });
            },
            { threshold: 0.05, rootMargin: '0px 0px -20px 0px' }
        );

        const allStyled = container.querySelectorAll<HTMLElement>('[style]');
        const heroEls: HTMLElement[] = [];

        allStyled.forEach((el) => {
            const name = el.getAttribute('data-framer-name') || '';
            const st = el.getAttribute('style') || '';

            if (heroImmediateNames.has(name)) {
                heroEls.push(el);
                return;
            }

            if (
                st.includes('will-change:transform') ||
                st.includes('opacity:0;') ||
                st.includes('opacity:0.001')
            ) {
                // Skip inner spans of Photo Gallery captions or disabled RSVP buttons
                if (!name && (st.includes('cursor:not-allowed') || st.includes('white-space:nowrap'))) {
                    return;
                }
                // If it's a blurred word span inside a heading, observe its parent heading or itself
                io.observe(el);
            }
        });

        const heroTimer = window.setTimeout(() => {
            heroEls.forEach((el) => revealElement(el));
        }, 60);

        cleanups.push(() => {
            window.clearTimeout(heroTimer);
            io.disconnect();
        });

        // =========================================================================
        // 2. WAVING FLAG WEBGL2 SHADER
        // =========================================================================
        const flagContainers = container.querySelectorAll<HTMLElement>(
            '[data-framer-name="Waving Flag"]'
        );
        flagContainers.forEach((fc) => {
            const canvas = fc.querySelector('canvas');
            if (canvas) {
                cleanups.push(
                    initWavingFlagCanvas(
                        canvas as HTMLCanvasElement,
                        '/website-templates/ram-mandir/Mr5CWcNPJMlbL9TvpxtjbiK8yo.png'
                    )
                );
            }
        });

        // =========================================================================
        // 3. 3D FLOCKING BIRDS IN THE DAWN SKY
        // =========================================================================
        const birdContainers = container.querySelectorAll<HTMLElement>(
            '[data-framer-name="Flocking Birds"]'
        );
        birdContainers.forEach((bc) => {
            cleanups.push(initFlockingBirds(bc));
        });

        // =========================================================================
        // 4. INTERACTIVE SPRING-PHYSICS HANGING BELLS + TEMPLE BELL AUDIO CHIME
        // =========================================================================
        const bellAudio = new Audio(
            '/website-templates/ram-mandir/h45eKdEQgEZsNQLY8z9lrI3tuY.mp3'
        );
        bellAudio.preload = 'auto';
        let lastBellPlay = 0;

        const playBellChime = () => {
            const now = performance.now();
            if (now - lastBellPlay < 500) return;
            lastBellPlay = now;
            try {
                const clone = bellAudio.cloneNode(true) as HTMLAudioElement;
                clone.volume = 0.6;
                clone.play().catch(() => {});
            } catch {
                /* ignore audio restriction */
            }
        };

        const bellContainers = container.querySelectorAll<HTMLElement>(
            '[data-framer-name^="Hanging Bell"]'
        );
        const bellStates = Array.from(bellContainers).map((bc, idx) => {
            const innerSwing = bc.querySelector<HTMLElement>('div[style*="transform-origin:50% 0%"]');
            if (innerSwing) {
                innerSwing.style.cursor = 'pointer';
            }
            return {
                container: bc,
                inner: innerSwing,
                angle: 0,
                vel: 0,
                impulse: 0,
                hovered: false,
                phaseOffset: idx * 1.15,
            };
        });

        const onPointerMoveBells = (e: PointerEvent) => {
            if (e.pointerType && e.pointerType !== 'mouse') return;
            bellStates.forEach((b) => {
                if (!b.inner) return;
                const r = b.container.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) return;
                const cx = r.left + r.width * 0.5;
                const cy = r.top + r.height * 0.55;
                const dx = e.clientX - cx;
                const dy = e.clientY - cy;
                const dist = Math.hypot(dx, dy);
                const radius = 65;
                if (dist < radius) {
                    const strength = 1 - dist / radius;
                    const dir = dx === 0 ? 1 : Math.sign(dx);
                    b.impulse = dir * strength * 18;
                    if (!b.hovered) {
                        b.hovered = true;
                        playBellChime();
                    }
                } else {
                    b.impulse = 0;
                    b.hovered = false;
                }
            });
        };

        bellStates.forEach((b) => {
            const onTap = (e: PointerEvent) => {
                const r = b.container.getBoundingClientRect();
                const cx = r.left + r.width * 0.5;
                const dx = e.clientX - cx;
                const dir = dx === 0 ? 1 : Math.sign(dx);
                b.impulse = dir * 18;
                playBellChime();
                window.setTimeout(() => {
                    b.impulse = 0;
                }, 180);
            };
            b.container.addEventListener('pointerdown', onTap);
            cleanups.push(() => b.container.removeEventListener('pointerdown', onTap));
        });

        window.addEventListener('pointermove', onPointerMoveBells, { passive: true });
        cleanups.push(() => window.removeEventListener('pointermove', onPointerMoveBells));

        let bellRaf = 0;
        let lastBellFrame = performance.now();
        const animateBells = (now: number) => {
            const dt = Math.min((now - lastBellFrame) * 0.001, 0.05);
            lastBellFrame = now;
            const t = now * 0.001;

            bellStates.forEach((b) => {
                if (!b.inner) return;
                const idleTarget = Math.sin((t / 5) * Math.PI * 2 + b.phaseOffset) * 2.5;
                const target = idleTarget + b.impulse;
                // Spring stiffness: 40, damping: 6, mass: 1.5
                const force = 40 * (target - b.angle) - 6 * b.vel;
                b.vel += (force / 1.5) * dt;
                b.angle += b.vel * dt;
                b.inner.style.transform = `rotate(${b.angle.toFixed(2)}deg)`;
            });

            bellRaf = requestAnimationFrame(animateBells);
        };
        bellRaf = requestAnimationFrame(animateBells);
        cleanups.push(() => cancelAnimationFrame(bellRaf));

        // =========================================================================
        // 5. WORD-BY-WORD SCROLL-FILL MESSAGE & CIRCULAR PHOTO GALLERY WHEEL
        // =========================================================================
        const msgContainers = container.querySelectorAll<HTMLElement>(
            '[data-framer-name="Message Scroll Text"]'
        );

        // Hydrate Photo Gallery wheel with curated Indian wedding couple portraits & interactive controls
        const galleryContainers = container.querySelectorAll<HTMLElement>(
            '[data-framer-name="Photo Gallery"]'
        );
        const customGallery = (wedding as WebsiteTemplateProps['wedding'] & {
            galleryImages?: string[];
        })?.galleryImages;
        const galleryImages =
            Array.isArray(customGallery) && customGallery.length >= 4
                ? customGallery.map((src: string, idx: number) => ({
                      src,
                      caption: GALLERY_PLACEHOLDERS[idx % GALLERY_PLACEHOLDERS.length].caption,
                  }))
                : GALLERY_PLACEHOLDERS;

        const galleryWheels: Array<{
            container: HTMLElement;
            wheel: HTMLElement;
            manualOffset: number;
        }> = [];

        galleryContainers.forEach((gc) => {
            const imgs = gc.querySelectorAll<HTMLImageElement>('img');
            const doubled = [...galleryImages.slice(0, 5), ...galleryImages.slice(0, 5)];
            imgs.forEach((imgEl, idx) => {
                const item = doubled[idx % doubled.length];
                imgEl.src = item.src;
                imgEl.alt = item.caption;
                const cardFrame = imgEl.parentElement;
                if (cardFrame) {
                    cardFrame.style.cursor = 'pointer';
                    cardFrame.style.border = '2px solid rgba(221, 164, 93, 0.65)';
                    cardFrame.style.boxShadow = '0 8px 26px rgba(95, 37, 15, 0.18)';
                    cardFrame.style.transition = 'transform 0.25s ease, box-shadow 0.25s ease';
                    cardFrame.onmouseenter = () => {
                        cardFrame.style.transform = 'scale(1.06)';
                    };
                    cardFrame.onmouseleave = () => {
                        cardFrame.style.transform = 'scale(1)';
                    };
                    cardFrame.onclick = () => {
                        setLightboxImg(item);
                    };
                }
            });

            const wheel = gc.querySelector<HTMLElement>(
                'div[style*="transform-origin:center center"]'
            );
            if (wheel) {
                const state = { container: gc, wheel, manualOffset: 0 };
                galleryWheels.push(state);

                // Add UX Designer subtle Prev / Next control bar at the bottom of the gallery arc
                const outerWrap = gc.firstElementChild as HTMLElement | null;
                if (outerWrap && !outerWrap.querySelector('[data-rm-gallery-nav]')) {
                    const navBar = document.createElement('div');
                    navBar.setAttribute('data-rm-gallery-nav', '1');
                    navBar.style.cssText =
                        'position:absolute;bottom:14px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;z-index:20;background:rgba(255,248,240,0.92);border:1px solid rgba(221,164,93,0.55);padding:5px 12px;border-radius:999px;box-shadow:0 4px 16px rgba(95,37,15,0.12);backdrop-filter:blur(6px);';

                    const prevBtn = document.createElement('button');
                    prevBtn.type = 'button';
                    prevBtn.setAttribute('aria-label', 'Previous photo');
                    prevBtn.textContent = '←';
                    prevBtn.style.cssText =
                        'border:none;background:rgb(171,86,38);color:#fff;width:26px;height:26px;border-radius:50%;cursor:pointer;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;';
                    prevBtn.onclick = () => {
                        state.manualOffset -= 36;
                        updateScrollEffects();
                    };

                    const label = document.createElement('span');
                    label.textContent = 'Tap photo to view · Rotate gallery';
                    label.style.cssText =
                        'font-family:"Gotham Book",sans-serif;font-size:11px;font-weight:600;color:rgb(95,37,15);letter-spacing:0.04em;white-space:nowrap;';

                    const nextBtn = document.createElement('button');
                    nextBtn.type = 'button';
                    nextBtn.setAttribute('aria-label', 'Next photo');
                    nextBtn.textContent = '→';
                    nextBtn.style.cssText =
                        'border:none;background:rgb(171,86,38);color:#fff;width:26px;height:26px;border-radius:50%;cursor:pointer;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;';
                    nextBtn.onclick = () => {
                        state.manualOffset += 36;
                        updateScrollEffects();
                    };

                    navBar.appendChild(prevBtn);
                    navBar.appendChild(label);
                    navBar.appendChild(nextBtn);
                    outerWrap.appendChild(navBar);
                }
            }
        });

        const updateScrollEffects = () => {
            const vh = window.innerHeight || 800;

            // Update word-by-word scroll fill text
            msgContainers.forEach((mc) => {
                const r = mc.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) return;
                // Trigger start: top 85% of viewport; trigger end: bottom 30% of viewport
                const startY = vh * 0.85;
                const endY = vh * 0.25;
                const progress = Math.max(
                    0,
                    Math.min(1, (startY - r.top) / Math.max(1, startY - endY))
                );
                const spans = mc.querySelectorAll<HTMLElement>('span');
                const activeCount = Math.floor(progress * spans.length);
                spans.forEach((sp, idx) => {
                    sp.style.color =
                        idx <= activeCount ? 'rgb(95, 37, 15)' : 'rgba(95, 37, 15, 0.22)';
                });
            });

            // Update circular photo gallery rotation
            galleryWheels.forEach((gw) => {
                const r = gw.container.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) return;
                const center = r.top + r.height * 0.5;
                const progress = Math.max(
                    0,
                    Math.min(1, (vh - center) / Math.max(1, vh + r.height * 0.5))
                );
                const angle = progress * 180 + gw.manualOffset;
                gw.wheel.style.transition = 'transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)';
                gw.wheel.style.transform = `rotate(${angle.toFixed(2)}deg)`;
            });
        };

        window.addEventListener('scroll', updateScrollEffects, { passive: true });
        updateScrollEffects();
        cleanups.push(() => window.removeEventListener('scroll', updateScrollEffects));

        // =========================================================================
        // 6. EVENT PILLARS ("More details below") SMOOTH SCROLL TO LOCATION
        // =========================================================================
        const pillarNames = ['1', '2', '3', '4', '5', '6'];
        pillarNames.forEach((pName) => {
            const pillars = container.querySelectorAll<HTMLElement>(
                `[data-framer-name="${pName}"]`
            );
            pillars.forEach((pEl) => {
                pEl.style.cursor = 'pointer';
                const onClick = () => {
                    const locTargets = container.querySelectorAll<HTMLElement>(
                        '[data-framer-name="Location Map"]'
                    );
                    for (const lt of Array.from(locTargets)) {
                        if (lt.getBoundingClientRect().width > 0) {
                            lt.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            break;
                        }
                    }
                };
                pEl.addEventListener('click', onClick);
                cleanups.push(() => pEl.removeEventListener('click', onClick));
            });
        });

        // =========================================================================
        // 7. LIVE TICKING COUNTDOWN TIMER
        // =========================================================================
        // Default target date in the future (29 Aug 2027 18:00 IST or custom wedding date)
        const getTargetTimestamp = () => {
            const firstEvtDate = wedding?.events?.[0]?.date;
            if (firstEvtDate) {
                const parsed = new Date(firstEvtDate);
                if (!Number.isNaN(parsed.getTime()) && parsed.getTime() > Date.now()) {
                    return parsed.getTime();
                }
            }
            const fixedAug = new Date('2027-08-29T18:00:00+05:30').getTime();
            return fixedAug > Date.now() ? fixedAug : Date.now() + 89 * 86400 * 1000;
        };

        const targetTs = getTargetTimestamp();
        const countdownContainers = container.querySelectorAll<HTMLElement>(
            '[data-framer-name="Countdown Timer"]'
        );

        const updateCountdowns = () => {
            const diff = Math.max(0, targetTs - Date.now());
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
            const minutes = Math.floor((diff / (1000 * 60)) % 60);
            const seconds = Math.floor((diff / 1000) % 60);

            const pairs = [
                String(days).padStart(2, '0'),
                String(hours).padStart(2, '0'),
                String(minutes).padStart(2, '0'),
                String(seconds).padStart(2, '0'),
            ];

            countdownContainers.forEach((cc) => {
                const spans = cc.querySelectorAll<HTMLElement>('span');
                if (spans.length >= 8) {
                    spans[0].textContent = pairs[0][0];
                    spans[1].textContent = pairs[0][1];
                    spans[2].textContent = pairs[1][0];
                    spans[3].textContent = pairs[1][1];
                    spans[4].textContent = pairs[2][0];
                    spans[5].textContent = pairs[2][1];
                    spans[6].textContent = pairs[3][0];
                    spans[7].textContent = pairs[3][1];
                }
            });
        };

        updateCountdowns();
        const countdownInterval = window.setInterval(updateCountdowns, 1000);
        cleanups.push(() => window.clearInterval(countdownInterval));

        // =========================================================================
        // 8. INTERACTIVE LOCATION MAP WITH MULTI-LOCATION SWITCHER & COPY ADDRESS
        // =========================================================================
        const customLocations: LocationOption[] =
            Array.isArray(wedding?.events) &&
            wedding.events.length > 0 &&
            wedding.id !== 'preview' &&
            wedding.id !== 'demo-preview'
                ? wedding.events.slice(0, 3).map((evt, idx) => ({
                      buttonLabel: evt.name || `Location ${idx + 1}`,
                      coordinates: '18.5204, 73.8567',
                      overlayLabel: evt.name || 'Nearby Location',
                      addressHeader: evt.name || 'Venue Name',
                      addressSubtext: evt.venue || 'Pune, Maharashtra',
                      zoom: 14,
                  }))
                : DEFAULT_LOCATIONS;

        const mapContainers = container.querySelectorAll<HTMLElement>(
            '[data-framer-name="Location Map"]'
        );

        mapContainers.forEach((mc) => {
            const mapRegion = mc.querySelector<HTMLElement>('[role="region"]');
            const tapHint = Array.from(mc.querySelectorAll<HTMLElement>('div')).find(
                (d) => d.textContent?.trim() === 'Tap to interact with map'
            );
            const openMapsLink = mc.querySelector<HTMLAnchorElement>('a[href*="google.com/maps"]');
            const copyBtn = mc.querySelector<HTMLButtonElement>(
                'button[aria-label="Copy address to clipboard"]'
            );
            const recenterBtn = mc.querySelector<HTMLButtonElement>(
                'button[aria-label="Recenter map on location"]'
            );

            // Find the address header & subtext elements inside the copyBtn's parent card
            const addressCard = copyBtn?.parentElement;
            const addressHeaderEl = addressCard?.children[0] as HTMLElement | undefined;
            const addressSubtextEl = addressCard?.children[1] as HTMLElement | undefined;

            // Find the 3 location switcher buttons
            const allBtns = Array.from(mc.querySelectorAll<HTMLButtonElement>('button')).filter(
                (b) => b !== copyBtn && b !== recenterBtn
            );

            let activeIdx = 0;
            let mapUnlocked = false;
            const iframe = document.createElement('iframe');
            iframe.title = 'Wedding Venue Map';
            iframe.style.cssText =
                'width:100%;height:100%;border:0;display:block;pointer-events:none;';
            iframe.loading = 'lazy';

            if (mapRegion) {
                mapRegion.innerHTML = '';
                mapRegion.appendChild(iframe);
                mapRegion.parentElement?.addEventListener('click', () => {
                    if (!mapUnlocked) {
                        mapUnlocked = true;
                        iframe.style.pointerEvents = 'auto';
                        if (tapHint) tapHint.style.opacity = '0';
                    }
                });
            }

            const renderLocation = (idx: number) => {
                activeIdx = idx;
                const loc = customLocations[idx] || customLocations[0];
                const q = encodeURIComponent(loc.coordinates);
                iframe.src = `https://maps.google.com/maps?q=${q}&z=${loc.zoom}&output=embed`;

                if (openMapsLink) {
                    openMapsLink.href = `https://www.google.com/maps/search/?api=1&query=${q}`;
                }
                if (addressHeaderEl) addressHeaderEl.textContent = loc.addressHeader;
                if (addressSubtextEl) addressSubtextEl.textContent = loc.addressSubtext;

                allBtns.forEach((btn, bIdx) => {
                    const bLoc = customLocations[bIdx];
                    if (bLoc) btn.textContent = bLoc.buttonLabel;
                    const isSelected = bIdx === activeIdx;
                    btn.style.background = isSelected ? 'rgb(179, 116, 67)' : 'rgb(255, 255, 255)';
                    btn.style.color = isSelected ? 'rgb(255, 255, 255)' : 'rgb(95, 37, 15)';
                    btn.style.borderColor = isSelected ? 'rgb(179, 116, 67)' : 'rgb(208, 208, 208)';
                });
            };

            allBtns.forEach((btn, bIdx) => {
                btn.onclick = () => renderLocation(bIdx);
            });

            if (recenterBtn) {
                recenterBtn.onclick = () => renderLocation(activeIdx);
            }

            if (copyBtn) {
                const origHtml = copyBtn.innerHTML;
                copyBtn.onclick = () => {
                    const loc = customLocations[activeIdx] || customLocations[0];
                    const text = `${loc.addressHeader} — ${loc.addressSubtext}`;
                    navigator.clipboard?.writeText(text).then(() => {
                        copyBtn.innerHTML =
                            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
                        window.setTimeout(() => {
                            copyBtn.innerHTML = origHtml;
                        }, 1500);
                    });
                };
            }

            renderLocation(0);
        });

        // =========================================================================
        // 9. INTERACTIVE WHATSAPP RSVP FORM
        // =========================================================================
        const rsvpContainers = container.querySelectorAll<HTMLElement>(
            '[data-framer-name="RSVP Form"]'
        );
        const eventChoices =
            Array.isArray(wedding?.events) &&
            wedding.events.length > 0 &&
            wedding.id !== 'preview' &&
            wedding.id !== 'demo-preview'
                ? wedding.events.map((e) => e.name).filter(Boolean)
                : ['Mehendi', 'Sangeet', 'Wedding Ceremony', 'Reception'];

        rsvpContainers.forEach((rc) => {
            const nameInput = rc.querySelector<HTMLInputElement>('input[type="text"]');
            const eventBtn = rc.querySelector<HTMLButtonElement>('button[type="button"]');
            const peopleSelect = rc.querySelector<HTMLSelectElement>('select');
            const submitLink = rc.querySelector<HTMLAnchorElement>('a');

            if (!nameInput || !eventBtn || !peopleSelect || !submitLink) return;

            const selectedEvents = new Set<string>();
            const eventBtnWrap = eventBtn.parentElement;
            const eventLabelSpan = eventBtn.querySelector('span');

            // Create multi-select dropdown popover
            let dropdownEl: HTMLDivElement | null = null;
            if (eventBtnWrap) {
                dropdownEl = document.createElement('div');
                dropdownEl.style.cssText =
                    'display:none;position:absolute;top:calc(100% + 6px);left:0;right:0;background:#fff;border:1px solid rgb(224,224,224);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,0.12);padding:6px;z-index:1000;max-height:190px;overflow-y:auto;';

                eventChoices.forEach((choice) => {
                    const row = document.createElement('label');
                    row.style.cssText =
                        'display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;cursor:pointer;font-size:13px;color:rgb(95,37,15);user-select:none;';
                    row.onmouseenter = () => {
                        row.style.background = 'rgba(221, 164, 93, 0.14)';
                    };
                    row.onmouseleave = () => {
                        row.style.background = 'transparent';
                    };

                    const cb = document.createElement('input');
                    cb.type = 'checkbox';
                    cb.style.accentColor = 'rgb(171, 86, 38)';
                    cb.onchange = () => {
                        if (cb.checked) selectedEvents.add(choice);
                        else selectedEvents.delete(choice);
                        updateFormState();
                    };

                    const txt = document.createElement('span');
                    txt.textContent = choice;
                    row.appendChild(cb);
                    row.appendChild(txt);
                    dropdownEl!.appendChild(row);
                });

                eventBtnWrap.appendChild(dropdownEl);

                eventBtn.onclick = (e) => {
                    e.stopPropagation();
                    if (!dropdownEl) return;
                    const isOpen = dropdownEl.style.display === 'block';
                    dropdownEl.style.display = isOpen ? 'none' : 'block';
                };
            }

            const updateFormState = () => {
                const nameVal = nameInput.value.trim();
                const evts = Array.from(selectedEvents);
                const peopleVal = peopleSelect.value;

                if (eventLabelSpan) {
                    eventLabelSpan.textContent =
                        evts.length > 0 ? evts.join(', ') : 'Select Event';
                    eventBtn.style.color =
                        evts.length > 0 ? 'rgb(95, 37, 15)' : 'rgba(0,0,0,0.4)';
                }
                if (peopleVal) {
                    peopleSelect.style.color = 'rgb(95, 37, 15)';
                }

                const isValid = nameVal.length > 0 && evts.length > 0 && peopleVal.length > 0;
                submitLink.style.opacity = isValid ? '1' : '0.5';
                submitLink.style.cursor = isValid ? 'pointer' : 'not-allowed';

                if (isValid) {
                    const phoneRaw = cleanText(wedding?.rsvpContact).replace(/\D/g, '');
                    const waPhone = phoneRaw.length >= 10 ? phoneRaw : '919819200906';
                    const msg = `Hi! I'd like to RSVP.\nName: ${nameVal}\nEvent(s): ${evts.join(', ')}\nNumber of People: ${peopleVal}`;
                    submitLink.href = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
                    submitLink.target = '_blank';
                    submitLink.rel = 'noopener noreferrer';
                } else {
                    submitLink.removeAttribute('href');
                }
            };

            nameInput.addEventListener('input', updateFormState);
            peopleSelect.addEventListener('change', updateFormState);

            submitLink.onclick = (e) => {
                const nameVal = nameInput.value.trim();
                const evts = Array.from(selectedEvents);
                const peopleVal = peopleSelect.value;
                if (!nameVal || evts.length === 0 || !peopleVal) {
                    e.preventDefault();
                    return;
                }
                // Also fire studio backend RSVP if this is a live wedding
                if (
                    wedding?.id &&
                    wedding.id !== 'preview' &&
                    wedding.id !== 'demo-preview' &&
                    !isPreview
                ) {
                    fetch(`/api/rsvp/${wedding.id}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            guestName: nameVal,
                            status: 'attending',
                            adultCount: Number(peopleVal) || 1,
                            childCount: 0,
                            phone: '',
                            message: `Events: ${evts.join(', ')}`,
                        }),
                    }).catch(() => {});
                }
            };

            const onDocClick = (e: MouseEvent) => {
                if (dropdownEl && eventBtnWrap && !eventBtnWrap.contains(e.target as Node)) {
                    dropdownEl.style.display = 'none';
                }
            };
            document.addEventListener('click', onDocClick);
            cleanups.push(() => {
                document.removeEventListener('click', onDocClick);
                nameInput.removeEventListener('input', updateFormState);
                peopleSelect.removeEventListener('change', updateFormState);
            });
        });

        return () => {
            cleanups.forEach((fn) => fn());
        };
    }, [customizedHtml, wedding, isPreview]);

    return (
        <div
            style={{
                width: '100%',
                minHeight: '100vh',
                backgroundColor: '#ffffff',
                position: 'relative',
                overflowX: 'hidden',
            }}
        >
            <link
                rel="stylesheet"
                href="/website-templates/ram-mandir/ram-mandir-framer.css"
            />
            <link
                rel="stylesheet"
                href="https://fonts.googleapis.com/css2?family=Alegreya:wght@700&family=Alike+Angular&display=swap"
            />

            <div
                ref={rootRef}
                dangerouslySetInnerHTML={{ __html: customizedHtml }}
            />

            {/* Full-Screen Photo Lightbox Modal */}
            {lightboxImg && (
                <div
                    role="dialog"
                    aria-modal="true"
                    onClick={() => setLightboxImg(null)}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 99999,
                        backgroundColor: 'rgba(28, 12, 5, 0.88)',
                        backdropFilter: 'blur(8px)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '24px',
                        cursor: 'zoom-out',
                    }}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            position: 'relative',
                            maxWidth: '540px',
                            width: '100%',
                            background: '#FFF8F0',
                            border: '2px solid #DDA45D',
                            borderRadius: '20px',
                            padding: '12px',
                            boxShadow: '0 24px 64px rgba(0, 0, 0, 0.45)',
                            cursor: 'default',
                        }}
                    >
                        <button
                            type="button"
                            onClick={() => setLightboxImg(null)}
                            aria-label="Close photo preview"
                            style={{
                                position: 'absolute',
                                top: '-14px',
                                right: '-14px',
                                width: '36px',
                                height: '36px',
                                borderRadius: '50%',
                                border: '2px solid #DDA45D',
                                background: 'rgb(95, 37, 15)',
                                color: '#fff',
                                fontSize: '18px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
                            }}
                        >
                            ×
                        </button>
                        <img
                            src={lightboxImg.src}
                            alt={lightboxImg.caption}
                            style={{
                                width: '100%',
                                maxHeight: '72vh',
                                objectFit: 'cover',
                                borderRadius: '14px',
                                display: 'block',
                            }}
                        />
                        <p
                            style={{
                                marginTop: '10px',
                                marginBottom: '2px',
                                textAlign: 'center',
                                fontFamily: '"IvyOra Display Medium", serif',
                                fontSize: '16px',
                                color: 'rgb(95, 37, 15)',
                                letterSpacing: '0.08em',
                            }}
                        >
                            {lightboxImg.caption}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
