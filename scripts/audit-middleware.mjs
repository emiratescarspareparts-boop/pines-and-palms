// audit-data.mjs — run with: node audit-data.mjs
import baseCityData from '../public/lib/basecity.json' with { type: 'json' };
import carData from '../public/lib/car-data.json' with { type: 'json' };

const suspiciousPattern = /%[0-9a-fA-F]{2}|\+/;

console.log('--- Checking basecity.json ---');
baseCityData.forEach((item, idx) => {
    const city = String(item?.city ?? '');
    if (suspiciousPattern.test(city) || city !== city.trim()) {
        console.log(`[basecity.json #${idx}]`, { city });
    }
});

console.log('--- Checking car-data.json ---');
carData.forEach((item, idx) => {
    const make = String(item?.make ?? '');
    const model = String(item?.model ?? '');
    if (
        suspiciousPattern.test(make) ||
        suspiciousPattern.test(model) ||
        make !== make.trim() ||
        model !== model.trim()
    ) {
        console.log(`[car-data.json #${idx}]`, { make, model });
    }
});