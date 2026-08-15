"use strict";
// api.ts — Text LLM, Vision LLM, Image Generation clients
window.RP = window.RP || {};
function throwIfNoKey(key, name) {
    if (!key)
        throw new Error('请先在设置中填入 ' + name);
}
async function fetchJson(url, opts, timeoutMs) {
    const ms = timeoutMs || 30000;
    const controller = new AbortController();
    const timer = setTimeout(function () {
        controller.abort();
    }, ms);
    try {
        const resp = await fetch(url, Object.assign({}, opts, { signal: controller.signal }));
        clearTimeout(timer);
        const text = await resp.text();
        let data;
        try {
            data = JSON.parse(text);
        }
        catch (e) {
            data = { _raw: text };
        }
        if (!resp.ok) {
            const errMsg = data.error
                ? (typeof data.error === 'string' ? data.error : (data.error.message || JSON.stringify(data.error)))
                : text.slice(0, 200);
            throw new Error('API 错误 (' + resp.status + '): ' + errMsg);
        }
        return data;
    }
    catch (err) {
        clearTimeout(timer);
        const errName = err === null || err === void 0 ? void 0 : err.name;
        if (errName === 'AbortError') {
            throw new Error('请求超时 (' + ms + 'ms)，请检查网络或 API 服务');
        }
        throw err;
    }
}
// Text LLM
RP.callLLM = async function (text, settings) {
    var _a, _b, _c;
    throwIfNoKey(settings.apiKey, 'LLM API Key');
    const body = {
        model: settings.model || 'deepseek-chat',
        messages: [
            { role: 'system', content: settings.systemPrompt },
            { role: 'user', content: text }
        ],
        max_tokens: 500,
        temperature: 0.8
    };
    const data = await fetchJson((settings.apiBase || 'https://api.deepseek.com') + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + settings.apiKey },
        body: JSON.stringify(body)
    });
    return ((_c = (_b = (_a = data.choices) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.message) === null || _c === void 0 ? void 0 : _c.content) || '(日记沉默了…)';
};
// Vision LLM
RP.callVisionLLM = async function (imageBase64, settings) {
    var _a, _b, _c;
    throwIfNoKey(settings.visionApiKey, 'Vision API Key');
    const body = {
        model: settings.visionModel || 'gpt-4o',
        messages: [
            { role: 'system', content: settings.systemPrompt },
            { role: 'user', content: [
                    { type: 'image_url', image_url: { url: imageBase64 } },
                    { type: 'text', text: '请描述这幅画并回应。如果你想画一幅画来回应，请在回复末尾另起一行写上 ---DRAW---，然后下一行用英文描述你想画的画面。不要使用这个格式除非你真的想画图。' }
                ] }
        ],
        max_tokens: 800,
        temperature: 0.8
    };
    const data = await fetchJson((settings.visionApiBase || 'https://api.openai.com') + '/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + settings.visionApiKey },
        body: JSON.stringify(body)
    });
    return RP._parseVisionResponse(((_c = (_b = (_a = data.choices) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.message) === null || _c === void 0 ? void 0 : _c.content) || '');
};
RP._parseVisionResponse = function (raw) {
    let drawPrompt = null;
    let text = raw;
    const drawIdx = raw.indexOf('---DRAW---');
    if (drawIdx !== -1) {
        text = raw.substring(0, drawIdx).trim();
        let after = raw.substring(drawIdx + '---DRAW---'.length).trim();
        const endIdx = after.search(/---\w+---/);
        if (endIdx !== -1)
            after = after.substring(0, endIdx).trim();
        drawPrompt = after || null;
    }
    return { text: text || raw, drawPrompt: drawPrompt };
};
// Image Generation
RP.generateImage = async function (prompt, settings) {
    var _a, _b;
    throwIfNoKey(settings.imageGenApiKey, 'Image Gen API Key');
    const size = settings.imageGenSize || '1024x1024';
    const body = { model: settings.imageGenModel || 'dall-e-3', prompt: prompt, n: 1, size: size, response_format: 'url' };
    const data = await fetchJson((settings.imageGenApiBase || 'https://api.openai.com') + '/v1/images/generations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + settings.imageGenApiKey },
        body: JSON.stringify(body)
    });
    const imageUrl = (_b = (_a = data.data) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.url;
    if (!imageUrl)
        throw new Error('图像生成 API 未返回图片 URL');
    return RP._loadImage(imageUrl);
};
RP._loadImage = function (src) {
    return new Promise(function (resolve, reject) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = function () { resolve(img); };
        img.onerror = function () { reject(new Error('无法加载生成的图片')); };
        img.src = src;
    });
};
