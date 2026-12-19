/**
 * Copies the instrument pictures from the manual of your own Pianoteq installation.
 * They belong to Modartt: they are ignored by git, and must not be published.
 *
 * Usage: npm run import-pictures -- "/path/to/Pianoteq 9/Documentation/pianoteq-english.html"
 */
const fs = require('fs');
const path = require('path');

const manual = process.argv[2];
if (!manual) {
    console.error('Usage: npm run import-pictures -- "/path/to/Documentation/pianoteq-english.html"');
    process.exit(1);
}

const output = path.join(__dirname, '..', 'public', 'instruments');
const slug = (heading) => heading
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (m, code) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z])(uml|acute|grave|circ);/gi, '$1')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^[\d-]+|-+$/g, '');

const html = fs.readFileSync(manual, 'utf8');
const parts = /<h([1-4])[^>]*>([\s\S]*?)<\/h\1>|data:image\/webp;base64,([A-Za-z0-9+/=\s]+)/g;
let part, name = null, isInstruments = false, count = 0;
fs.mkdirSync(output, { recursive: true });
while ((part = parts.exec(html))) {
    if (part[2] !== undefined) {
        name = slug(part[2]);
        if (part[1] === '1') {
            isInstruments = name === 'instruments';
        }
    } else if (isInstruments && name) {
        //Only the first picture of each section
        fs.writeFileSync(path.join(output, `${name}.webp`), Buffer.from(part[3], 'base64'));
        console.log(name);
        name = null;
        count++;
    }
}
console.log(`${count} pictures copied`);
process.exit(count > 0 ? 0 : 1);
