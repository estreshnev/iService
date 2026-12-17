// Shared rules for suggestions, keyboard selection and price lookup.
const repairCatalog = (() => {
    const words = {
        айфон: 'iphone', айфоны: 'iphone', айф: 'iphone', айпад: 'ipad', айпэд: 'ipad',
        макбук: 'macbook', аймак: 'imac', эпл: 'apple', эппл: 'apple', вотч: 'watch',
        самсунг: 'samsung', галакси: 'galaxy', гэлакси: 'galaxy',
        сяоми: 'xiaomi', ксиаоми: 'xiaomi', редми: 'redmi', поко: 'poco', ми: 'mi',
        хуавей: 'huawei', хуавэй: 'huawei', хонор: 'honor', реалми: 'realme',
        асус: 'asus', леново: 'lenovo', нокиа: 'nokia', сони: 'sony', оппо: 'oppo',
        про: 'pro', макс: 'max', промакс: 'promax', мини: 'mini', плюс: 'plus',
        эйр: 'air', эир: 'air', се: 'se', сэ: 'se', икс: 'x', ультра: 'ultra', лайт: 'lite',
        ноут: 'note', а: 'a', с: 's', м: 'm', х: 'x', е: 'e', т: 't',
        эс: 's', эр: 'r', иксэс: 'xs', иксэр: 'xr', хр: 'xr', хс: 'xs'
    };

    const normalize = value => value.toLowerCase()
        .replace(/[а-яё]+/g, word => words[word] || word)
        .replace(/\+/g, 'plus')
        .replace(/[\s.,()"'‑–—-]/g, '')
        .replace(/^apple(i(?:phone|pad|mac)|macbook)/, '$1');

    function indexDevices(entries) {
        const devices = new Map();
        for (const { model, category } of entries) {
            const id = category + '::' + model;
            if (devices.has(id)) continue;
            const key = normalize(model);
            const keys = [key];
            if (key.startsWith('samsunggalaxy')) keys.push(key.replace('galaxy', ''), key.slice(7));
            if (/^xiaomi(redmi|poco)/.test(key)) keys.push(key.slice(6));
            devices.set(id, { name: model, group: category, keys, groupKey: normalize(category) });
        }
        return [...devices.values()];
    }

    // Complete only the last word for suggestions. A guessed ending must
    // never select a model or display its price on Enter.
    function suggestionKeys(input, query) {
        const keys = new Set([query]);
        const text = input.trim().toLowerCase();
        const tail = text.match(/[а-яё]+$/);
        if (tail) {
            const start = text.slice(0, tail.index);
            for (const word of Object.keys(words)) {
                if (word.startsWith(tail[0])) keys.add(normalize(start + word));
            }
        }
        return [...keys];
    }

    function search(devices, input) {
        const query = normalize(input);
        if (!input.trim()) return { items: devices, status: 'empty' };
        if (!query) return { items: [], status: 'not_found' };

        const suggestions = suggestionKeys(input, query);
        const exact = [];
        const partial = [];
        for (const device of devices) {
            if (device.keys.includes(query)) exact.push(device);
            else if (suggestions.some(term =>
                device.groupKey.includes(term) || device.keys.some(key => key.includes(term))
            )) {
                partial.push(device);
            }
        }
        const items = exact.concat(partial);
        // A partial match, even a lone one, may be a different model.
        const device = exact.length === 1 ? exact[0] : undefined;
        return { items, device, status: device ? 'matched' : items.length ? 'choose_model' : 'not_found' };
    }

    const onRequest = price => /^(?:[-–—]+|(?:цена )?по запросу|укажите цену)?$/i.test((price || '').trim());

    function priceStatus(rows) {
        const priced = rows.filter(row => !onRequest(row.price)).length;
        if (!priced) return 'on_request';
        return priced === rows.length ? 'found' : 'partial';
    }

    return { indexDevices, search, onRequest, priceStatus };
})();
