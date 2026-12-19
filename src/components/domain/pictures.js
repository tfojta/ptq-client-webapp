/**
 * Pictures copied by scripts/import-pictures.js, by license and name of the instrument.
 * photo: on a white background, stage: a capture of Pianoteq to crop, cover: fills the panel
 */
const pictures = [
    [/karsten/i, "karsten-collection", "cover"],
    [/kremsegg/i, "kremsegg-collection", "cover"],
    [/steinway d/i, "steinway-model-d-grand-pianos", "photo"],
    [/steinway b/i, "steinway-model-b-grand-piano", "photo"],
    [/kawai/i, "shigeru-kawai-sk-ex-concert-grand", "photo"],
    [/yfx/i, "japanese-yfx-concert-grand", "photo"],
    [/b(ö|oe?)sendorfer/i, "bosendorfer-concert-grand-280vc", "photo"],
    [/bechstein/i, "c-bechstein-digital-grand-piano", "photo"],
    [/petrof/i, "ant-petrof-275-and-petrof-284-mistral-grand-pianos", "photo"],
    [/steingraeber/i, "steingraeber-e-272-grand-piano", "photo"],
    [/grotrian/i, "grotrian-concert-royal-grand-piano", "photo"],
    [/bl(ü|ue?)thner/i, "bluthner-model-1-grand-piano", "photo"],
    [/\bk2\b/i, "k2-grand-piano", "photo"],
    [/\byc5\b/i, "yc5-rock-grand-piano", "photo"],
    [/\bu4\b/i, "u4-upright-piano", "photo"],
    [/ruckers/i, "hans-ruckers-harpsichord", "photo"],
    [/guitar/i, "classical-guitar", "stage"],
    [/\bharp\b/i, "harp", "stage"],
    [/hohner|clavinet|pianet|electra/i, "hohner-collection", "stage"],
    [/vintage (tines|reeds)/i, "electric-pianos", "stage"],
    [/syngular/i, "syngular", "stage"],
    [/vibraphone/i, "vibraphones", "stage"],
    [/xylophone|marimba/i, "xylophone-and-marimba", "stage"],
    [/celesta|glockenspiel|toy piano|kalimba/i, "toy-piano-celesta-and-glockenspiel", "stage"],
    [/steelpan/i, "steelpans", "stage"],
    [/historical piano|harpsichord|clavichord|erard|pleyel/i, "kivir-collection", "cover"],
];

/**
 * @returns the name and kind of the picture, or null when there is none
 */
export function pictureFor({ instr = "", license = "", className = "" }) {
    const description = `${license} ${instr} ${className}`;
    const found = pictures.find(([pattern]) => pattern.test(description));
    return found ? { name: found[1], kind: found[2] } : null;
}
