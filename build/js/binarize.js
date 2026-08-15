"use strict";
// binarize.ts — Otsu adaptive threshold binarization
window.RP = window.RP || {};
const PAPER_R = 240, PAPER_G = 230, PAPER_B = 211;
const INK_R = 44, INK_G = 24, INK_B = 16;
RP.binarize = function (source, targetCanvas, options) {
    const opts = options || {};
    const algo = opts.algorithm || 'otsu';
    const fixedT = opts.threshold || 128;
    let w, h;
    if (source instanceof HTMLImageElement) {
        w = source.naturalWidth || source.width;
        h = source.naturalHeight || source.height;
    }
    else {
        w = source.width;
        h = source.height;
    }
    targetCanvas.width = w;
    targetCanvas.height = h;
    const ctx = targetCanvas.getContext('2d');
    ctx.drawImage(source, 0, 0);
    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;
    const len = data.length;
    let threshold;
    if (algo === 'fixed') {
        threshold = fixedT;
    }
    else {
        const histogram = new Array(256);
        for (let i = 0; i < 256; i++)
            histogram[i] = 0;
        for (let i = 0; i < len; i += 4) {
            const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
            if (a < 128) {
                histogram[255]++;
                continue;
            }
            const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
            histogram[gray]++;
        }
        const total = w * h;
        let sum = 0;
        for (let t = 0; t < 256; t++)
            sum += t * histogram[t];
        let sumB = 0, wB = 0, maxVariance = 0;
        threshold = 128;
        for (let t = 0; t < 256; t++) {
            wB += histogram[t];
            if (wB === 0)
                continue;
            const wF = total - wB;
            if (wF === 0)
                break;
            sumB += t * histogram[t];
            const mB = sumB / wB;
            const mF = (sum - sumB) / wF;
            const variance = wB * wF * (mB - mF) * (mB - mF);
            if (variance > maxVariance) {
                maxVariance = variance;
                threshold = t;
            }
        }
    }
    for (let i = 0; i < len; i += 4) {
        const a = data[i + 3];
        if (a < 128) {
            data[i] = PAPER_R;
            data[i + 1] = PAPER_G;
            data[i + 2] = PAPER_B;
            data[i + 3] = 255;
            continue;
        }
        const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
        if (gray > threshold) {
            data[i] = PAPER_R;
            data[i + 1] = PAPER_G;
            data[i + 2] = PAPER_B;
        }
        else {
            data[i] = INK_R;
            data[i + 1] = INK_G;
            data[i + 2] = INK_B;
        }
        data[i + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
};
