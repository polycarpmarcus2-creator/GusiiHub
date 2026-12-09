const PROMPT = `Review the supplied still frames sampled from a housing video. Extract only facts legible in the frames; never guess a phone number, rent, house type, or area. Return exactly one JSON object with: is_housing_listing (boolean), title (string), house_type (string), area (string; include Kisii only if explicitly shown), rent_amount (number or null), poster_name (string), poster_contact (string), description (string), recommended_frame_indexes (array of zero-based indexes). Recommend up to 5 clear property photos, avoiding frames dominated by text or phone numbers. Use empty strings or null for unknown values.`;

function jsonFromText(value) {
    const text = String(value || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start < 0 || end < start) throw new Error('Invalid AI response');
    return JSON.parse(text.slice(start, end + 1));
}

function normalize(result, count) {
    const rent = result.rent_amount === null || result.rent_amount === '' ? NaN : Number(result.rent_amount);
    return {
        is_housing_listing: result.is_housing_listing === true,
        title: typeof result.title === 'string' ? result.title.slice(0, 140) : '',
        house_type: typeof result.house_type === 'string' ? result.house_type.slice(0, 80) : '',
        area: typeof result.area === 'string' ? result.area.slice(0, 160) : '',
        rent_amount: Number.isFinite(rent) && rent >= 0 ? rent : '',
        poster_name: typeof result.poster_name === 'string' ? result.poster_name.slice(0, 120) : '',
        poster_contact: typeof result.poster_contact === 'string' ? result.poster_contact.replace(/[^+\d]/g, '').slice(0, 32) : '',
        description: typeof result.description === 'string' ? result.description.slice(0, 1500) : '',
        recommended_frame_indexes: Array.isArray(result.recommended_frame_indexes)
            ? [...new Set(result.recommended_frame_indexes.map(Number).filter(index => Number.isInteger(index) && index >= 0 && index < count))].slice(0, 5)
            : []
    };
}

async function askGemini(frames) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error('Gemini is not configured');
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const parts = [{ text: PROMPT }];
    for (const frame of frames) parts.push({ inline_data: { mime_type: frame.mimetype, data: frame.buffer.toString('base64') } });
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.1 } }),
        signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) throw new Error(`Gemini returned ${response.status}`);
    const payload = await response.json();
    const content = payload.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('');
    if (!content) throw new Error('Gemini returned no content');
    return jsonFromText(content);
}

async function askOpenRouter(frames) {
    const key = process.env.OPENROUTER_API_KEY;
    const model = process.env.OPENROUTER_MODEL;
    if (!key || !model) throw new Error('OpenRouter is not configured');
    const content = [{ type: 'text', text: PROMPT }];
    for (const frame of frames) content.push({ type: 'image_url', image_url: { url: `data:${frame.mimetype};base64,${frame.buffer.toString('base64')}` } });
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'HTTP-Referer': process.env.FRONTEND_URL || 'https://gusiihub.vercel.app', 'X-Title': 'GusiiHub Mission' },
        body: JSON.stringify({ model, messages: [{ role: 'user', content }], temperature: 0.1, response_format: { type: 'json_object' } }),
        signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) throw new Error(`OpenRouter returned ${response.status}`);
    const payload = await response.json();
    const text = payload.choices?.[0]?.message?.content;
    if (!text) throw new Error('OpenRouter returned no content');
    return jsonFromText(text);
}

export async function extractMissionDetails(frames) {
    const providers = [
        ['Gemini', Boolean(process.env.GEMINI_API_KEY), () => askGemini(frames)],
        ['OpenRouter', Boolean(process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_MODEL), () => askOpenRouter(frames)]
    ];
    const failures = [];
    for (const [name, configured, run] of providers) {
        if (!configured) continue;
        try {
            return { provider: name, details: normalize(await run(), frames.length) };
        } catch (error) {
            failures.push(`${name} (${error.message})`);
            console.warn(`[Mission AI] ${name} failed; trying the next configured provider.`);
        }
    }
    if (!failures.length) throw new Error('AI assistance is not configured. Set GEMINI_API_KEY or both OPENROUTER_API_KEY and OPENROUTER_MODEL.');
    throw new Error(`All configured AI providers failed: ${failures.join('; ')}`);
}
