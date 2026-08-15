"use strict";
// animation.ts — Text reveal animation, canvas fade transitions, image display
window.RP = window.RP || {};
RP.fadeCanvas = function (ctx, canvas, cssW, cssH, duration) {
    const dur = duration || 600;
    const snap = RP.snapshotCanvas(canvas);
    return new Promise(function (resolve) {
        const start = performance.now();
        function frame(now) {
            const p = Math.min(1, (now - start) / dur);
            const alpha = 1 - p;
            RP.clearCanvas(ctx, cssW, cssH);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.drawImage(snap, 0, 0, cssW, cssH);
            ctx.globalAlpha = 1;
            ctx.restore();
            if (p < 1)
                requestAnimationFrame(frame);
            else {
                RP.clearCanvas(ctx, cssW, cssH);
                resolve();
            }
        }
        requestAnimationFrame(frame);
    });
};
RP.animateText = async function (ctx, text, cssW, cssH, settings, inkBounds) {
    const fontFamily = settings.fontFamily;
    let fontSize = settings.fontSize;
    const charDrawTime = settings.charDrawTime || 200;
    const minDim = Math.min(cssW, cssH);
    if (fontSize > minDim * 0.15)
        fontSize = Math.floor(minDim * 0.15);
    if (fontSize > cssW / 10)
        fontSize = Math.floor(cssW / 10);
    ctx.font = fontSize + 'px ' + fontFamily;
    ctx.fillStyle = 'rgba(44, 24, 16, 0.7)';
    ctx.textBaseline = 'middle';
    const margin = 40;
    const maxWidth = cssW - margin * 2;
    const lineHeight = fontSize * 1.6;
    const chars = [...text];
    const lines = [];
    let curLine = '';
    for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        if (ch === '\n') {
            lines.push(curLine);
            curLine = '';
            continue;
        }
        const testLine = curLine + ch;
        if (ctx.measureText(testLine).width > maxWidth && curLine.length > 0) {
            lines.push(curLine);
            curLine = ch;
        }
        else {
            curLine = testLine;
        }
    }
    if (curLine)
        lines.push(curLine);
    const textHeight = lines.length * lineHeight;
    let y;
    if (inkBounds) {
        const pad = fontSize * 0.8;
        const inkTop = inkBounds.minY - pad, inkBot = inkBounds.maxY + pad;
        const spaceAbove = inkTop - margin, spaceBelow = cssH - inkBot - margin;
        if (textHeight <= spaceAbove)
            y = Math.max(margin, inkTop - textHeight);
        else if (textHeight <= spaceBelow)
            y = inkBot;
        else if (spaceAbove >= spaceBelow)
            y = Math.max(margin, inkTop - textHeight);
        else
            y = inkBot;
    }
    else {
        y = Math.max(margin, (cssH - textHeight) / 2);
    }
    if (y < margin)
        y = margin;
    for (let li = 0; li < lines.length; li++) {
        const line = lines[li];
        const lineW = ctx.measureText(line).width;
        let x = Math.max(margin, (cssW - lineW) / 2);
        const drawY = y + lineHeight / 2;
        if (y + lineHeight > cssH)
            break;
        for (let ci = 0; ci < line.length; ci++) {
            const ch2 = line[ci];
            const chW = ctx.measureText(ch2).width;
            await RP._revealChar(ctx, ch2, x, drawY, chW, fontSize, charDrawTime);
            x += chW;
        }
        y += lineHeight;
    }
};
RP._revealChar = function (ctx, ch, x, y, chW, fH, charDrawTime) {
    return new Promise(function (resolve) {
        const start = performance.now(), top = y - fH / 2;
        function frame(now) {
            const p = Math.min(1, (now - start) / charDrawTime);
            const clipW = chW * (1 - Math.pow(1 - p, 3));
            ctx.clearRect(x, top, chW + 2, fH + 2);
            ctx.save();
            ctx.beginPath();
            ctx.rect(x, top, clipW, fH);
            ctx.clip();
            ctx.fillText(ch, x, y);
            ctx.restore();
            if (p < 1)
                requestAnimationFrame(frame);
            else
                resolve();
        }
        requestAnimationFrame(frame);
    });
};
RP.revealImage = function (ctx, image, cssW, cssH) {
    const offscreen = document.createElement('canvas');
    offscreen.width = cssW;
    offscreen.height = cssH;
    const offCtx = offscreen.getContext('2d');
    const imgW = image instanceof HTMLImageElement ? (image.naturalWidth || image.width) : image.width;
    const imgH = image instanceof HTMLImageElement ? (image.naturalHeight || image.height) : image.height;
    const maxW = cssW * 0.85, maxH = cssH * 0.85;
    const scale = Math.min(maxW / imgW, maxH / imgH, 1);
    const w = imgW * scale, h = imgH * scale;
    const x = (cssW - w) / 2, y = (cssH - h) / 2;
    offCtx.drawImage(image, x, y, w, h);
    const duration = 1200, start = performance.now();
    return new Promise(function (resolve) {
        function frame(now) {
            const p = Math.min(1, (now - start) / duration);
            const alpha = Math.pow(p, 0.5);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.drawImage(offscreen, 0, 0);
            ctx.globalAlpha = 1;
            ctx.restore();
            if (p < 1)
                requestAnimationFrame(frame);
            else
                resolve();
        }
        requestAnimationFrame(frame);
    });
};
