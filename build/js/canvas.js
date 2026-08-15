"use strict";
// canvas.ts — Canvas initialization, stroke drawing, snapshot, image rendering
window.RP = window.RP || {};
RP.INK = '#2c1810';
RP.PAPER = '#f0e6d3';
RP.initCanvas = function (wrapEl) {
    const canvas = document.createElement('canvas');
    canvas.id = 'canvas';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.cursor = 'crosshair';
    wrapEl.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    return { canvas: canvas, ctx: ctx };
};
RP.resizeCanvas = function (canvas, ctx, wrapEl) {
    const dpr = window.devicePixelRatio || 1;
    const r = wrapEl.getBoundingClientRect();
    const cssW = r.width, cssH = r.height;
    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    return { cssW: cssW, cssH: cssH, dpr: dpr };
};
RP.drawStroke = function (ctx, stroke, alpha) {
    if (stroke.xs.length === 0)
        return;
    alpha = alpha != null ? alpha : 1;
    ctx.save();
    ctx.strokeStyle = RP.INK;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(stroke.xs[0], stroke.ys[0]);
    for (let i = 1; i < stroke.xs.length; i++) {
        ctx.lineTo(stroke.xs[i], stroke.ys[i]);
    }
    ctx.stroke();
    ctx.restore();
};
RP.redrawAll = function (ctx, strokes, cssW, cssH) {
    RP.clearCanvas(ctx, cssW, cssH);
    for (let i = 0; i < strokes.length; i++) {
        RP.drawStroke(ctx, strokes[i], strokes[i].alpha);
    }
};
RP.clearCanvas = function (ctx, cssW, cssH) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
};
RP.snapshotCanvas = function (canvas) {
    const snap = document.createElement('canvas');
    snap.width = canvas.width;
    snap.height = canvas.height;
    snap.getContext('2d').drawImage(canvas, 0, 0);
    return snap;
};
RP.getInkBounds = function (strokes) {
    if (strokes.length === 0)
        return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < strokes.length; i++) {
        const s = strokes[i];
        for (let j = 0; j < s.xs.length; j++) {
            if (s.xs[j] < minX)
                minX = s.xs[j];
            if (s.xs[j] > maxX)
                maxX = s.xs[j];
            if (s.ys[j] < minY)
                minY = s.ys[j];
            if (s.ys[j] > maxY)
                maxY = s.ys[j];
        }
    }
    if (minX === Infinity)
        return null;
    return { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
};
RP.renderImage = function (ctx, image, cssW, cssH) {
    const imgW = image instanceof HTMLImageElement ? (image.naturalWidth || image.width) : image.width;
    const imgH = image instanceof HTMLImageElement ? (image.naturalHeight || image.height) : image.height;
    const maxW = cssW * 0.9;
    const maxH = cssH * 0.9;
    const scale = Math.min(maxW / imgW, maxH / imgH, 1);
    const w = imgW * scale;
    const h = imgH * scale;
    const x = (cssW - w) / 2;
    const y = (cssH - h) / 2;
    ctx.drawImage(image, x, y, w, h);
    return { x: x, y: y, w: w, h: h };
};
