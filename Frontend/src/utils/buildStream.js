// POST keeps the merchant brief out of URLs. The server emits one JSON data line per event.
export async function readSections(response, onSection) {
    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.message || 'Could not start this preview. Try again.');
    }
    if (!response.headers.get('content-type')?.includes('text/event-stream')) {
        const result = await response.json();
        if (!result.data?.products || !result.data.title) throw new Error('Preview unavailable. Please retry.');
        return result.data;
    }
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    const sections = {};
    let buffer = '';
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += value;
            const frames = buffer.split(/\r?\n\r?\n/);
            buffer = frames.pop();
            for (const frame of frames) {
                if (!frame.startsWith('data:')) continue;
                const { stage, data } = JSON.parse(frame.slice(5));
                if (stage !== 'catalog' && stage !== 'hero') continue;
                sections[stage] = data;
                onSection({ ...sections });
            }
        }
    } finally {
        await reader.cancel();
    }
    if (!sections.hero || !sections.catalog) {
        const missing = !sections.hero && !sections.catalog ? 'homepage' : sections.hero ? 'catalog' : 'hero';
        throw new Error('The ' + missing + ' did not finish. Retry to rebuild the page with this brand.');
    }
    return { ...sections.hero, ...sections.catalog, ideas: sections.catalog.products.map(item => item.name) };
}

export function catalogSummary(page) {
    const products = page?.products?.filter(item => item.include !== false) || [];
    const categories = new Set(products.map(item => item.category.trim().toLowerCase()));
    return [products.length + (products.length === 1 ? ' product' : ' products'),
        categories.size + (categories.size === 1 ? ' category' : ' categories'), page?.currency].filter(Boolean).join(' · ');
}
