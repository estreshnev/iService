// Run with node scripts/check-catalog.js. No browser or dependencies required.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const read = path => readFileSync(join(__dirname, '..', path), 'utf8');
const catalog = runInNewContext(read('js/catalog.js') + '\nrepairCatalog');
const entries = JSON.parse(read('config/price-list.js').split(' = ')[1].trim().slice(0, -1));
const devices = catalog.indexDevices(entries);
const lookup = input => catalog.search(devices, input);

for (const device of devices) {
    assert.equal(lookup(device.name).device, device, device.name);
}
// Check every keystroke, including incomplete names and model suffixes.
for (const [input, model] of [
    ['айфон 13 про макс', 'iPhone 13 Pro Max'],
    ['АЙФОН13МИНИ', 'iPhone 13 mini'],
    ['айпад эйр 4', 'iPad Air 4'],
    ['самсунг а10', 'Samsung Galaxy A10'],
    ['редми ноут 10', 'Xiaomi Redmi Note 10'],
    ['макбук про 13', 'MacBook Pro 13"']
]) {
    for (let length = 1; length <= input.length; length++) {
        const prefix = input.slice(0, length);
        assert.ok(lookup(prefix).items.some(item => item.name === model), prefix + ' → ' + model);
    }
}
for (const input of ['ай', 'айфо', 'айфон 13 пр', 'айфон 13 про ма', 'самсу']) {
    assert.equal(lookup(input).status, 'choose_model', input);
    assert.equal(lookup(input).device, undefined);
}
assert.ok(lookup('ай').items.some(item => item.group === 'iMac'));
assert.ok(lookup('айф').items.every(item => item.group === 'iPhone'));
for (const [input, model] of [
    ['айфон 13', 'iPhone 13'],
    ['iPhone13', 'iPhone 13'],
    ['АЙФОН-13 ПРО', 'iPhone 13 Pro'],
    ['айфон13промакс', 'iPhone 13 Pro Max'],
    ['айфон 13 мини', 'iPhone 13 mini'],
    ['айфон 8+', 'iPhone 8 Plus'],
    ['айфон икс эс', 'iPhone XS'],
    ['Samsung A10', 'Samsung Galaxy A10'],
    ['самсунг а10', 'Samsung Galaxy A10'],
    ['галакси А10', 'Samsung Galaxy A10'],
    ['Redmi Note 10', 'Xiaomi Redmi Note 10'],
    ['редми ноут 10', 'Xiaomi Redmi Note 10'],
    ['айпад эйр 4', 'iPad Air 4']
]) {
    const result = lookup(input);
    assert.equal(result.device?.name, model, input);
    assert.equal(result.items[0], result.device);
}
for (const input of ['Samsung', 'айфон', 'iPad', 'MacBook', 'Asus', '13']) {
    assert.equal(lookup(input).status, 'choose_model', input);
    assert.equal(lookup(input).device, undefined);
}
assert.equal(lookup('   ').status, 'empty');
assert.equal(lookup('айфон 99').status, 'not_found');
const diagnostics = entries.filter(row => row.service === 'Диагностика');
assert.ok(diagnostics.some(row => row.model === 'Samsung Galaxy A10'));
assert.ok(diagnostics.every(row => row.price === 'Бесплатно'));

const a10 = entries.filter(row => row.model === 'Samsung Galaxy A10');
const board = a10.filter(row => row.service === 'Ремонт материнской платы');
assert.equal(catalog.priceStatus(board), 'on_request');
assert.equal(catalog.priceStatus([...board, ...diagnostics]), 'partial');
assert.equal(catalog.priceStatus(diagnostics), 'found');
assert.equal(catalog.priceStatus([]), 'on_request');
for (const price of ['', '—', 'укажите цену', 'Цена по запросу', 'по запросу']) {
    assert.equal(catalog.onRequest(price), true);
}
console.log('Проверены модели (' + devices.length + '), диагностика (' + diagnostics.length + '), поиск и статусы цен.');
