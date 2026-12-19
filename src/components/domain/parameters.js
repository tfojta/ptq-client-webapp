/**
 * Pianoteq 9 renamed every parameter id, ex: "Effect[1].Param[2]" became "effect_1_param_2".
 * Converting both styles to the v9 one allows the same lookup to work with all versions.
 */
export function normalizeParameterId(id = "") {
    return id.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

//Parameters that were given a new name in v9, not only a new style of id
const v8Names = { impedance_cutoff: "cutoff_freq" };

export const isSwitch = (param) => param.text === "On" || param.text === "Off";
export const isOn = (param) => Boolean(param) && param.normalized_value >= 0.5;
export const valueWithUnit = (param) => param.unit ? `${param.text} ${param.unit}` : param.text;

/**
 * Effects are recognized by the prefix of their parameter names, ex: "Eff 2 PEQ2F"
 */
const effectTypes = [
    { prefix: "Del", name: "Delay", labels: { Mix: "Mix", Time: "Delay", Fb: "Feedback", Tone: "Tone", Pol: "Polarity", Ping: "Ping-pong" } },
    { prefix: "PEQ", name: "EQ", labels: {} },
    { prefix: "Trem", name: "Tremolo", labels: { Rate: "Rate", Dept: "Depth", Mono: "Mono", LfoSh: "Shape", LfoSk: "Skew" } },
    { prefix: "Wah", name: "Wah", labels: { Mix: "Mix", Pedal: "Wah", Thr: "Sensitivity", Rate: "Rate", Dep: "Depth" } },
    { prefix: "Pha", name: "Phaser", labels: { Mix: "Mix", Pedal: "Phasing", Fb: "Feedback", Rate: "Rate", Int: "Intensity", Stg: "Stages", Spr: "Stereo" } },
    { prefix: "Comp", name: "Comp", labels: { Mix: "Mix", R: "Ratio", Att: "Attack", Rel: "Release", Thr: "Threshold", Gain: "Gain", Kn: "Knee" } },
    { prefix: "Fla", name: "Flanger", labels: {} },
    { prefix: "Cho", name: "Chorus", labels: {} },
    { prefix: "Amp", name: "Amp", labels: {} },
    { prefix: "Fuz", name: "Fuzz", labels: {} },
];
const eqLabels = { F: "freq.", G: "gain", Q: "Q", T: "type" };

function effectLabel(type, shortName) {
    const band = shortName.match(/^PEQ(\d)([FGQT])$/);
    if (band) {
        return `${band[1]} ${eqLabels[band[2]]}`;
    }
    const rest = type ? shortName.slice(type.prefix.length) : shortName;
    return (type && type.labels[rest]) || rest || shortName;
}

export class InstrumentParameters {
    constructor(params = []) {
        this.parameters = params;
        this.paramsByIds = new Map(this.parameters.map((e) => [normalizeParameterId(e.id), e]));
    }

    /**
     * @param {String} id of the parameter, in either the v8 or v9 style
     * @returns the parameter as provided by Pianoteq, or undefined when this version does not have it
     */
    byId(id) {
        const key = normalizeParameterId(id);
        return this.paramsByIds.get(key) || this.paramsByIds.get(v8Names[key]);
    }

    /**
     * The meaning of an effect's numbered parameters depends on the Pianoteq version and on the effect loaded in the slot,
     * so it is read from the names. Unused ones are named "Eff n Param m" and left out.
     * @param {Number} slot of the effect, 1 to 3
     * @returns the name, the switch and the labelled parameters of the effect
     */
    effect(slot) {
        const prefix = `Eff ${slot} `;
        const used = [];
        for (let i = 1; i <= 8; i++) {
            const param = this.byId(`effect_${slot}_param_${i}`);
            if (param && param.name.startsWith(prefix) && !/ Param \d$/.test(param.name)) {
                used.push({ param, shortName: param.name.slice(prefix.length) });
            }
        }
        const type = used.length > 0 ? effectTypes.find((t) => used[0].shortName.startsWith(t.prefix)) : null;
        return {
            name: type ? type.name : used.length > 0 ? `FX ${slot}` : "None",
            isEmpty: used.length === 0,
            switchParam: this.byId(`effect_${slot}_switch`),
            params: used.map(({ param, shortName }) => ({ param, label: effectLabel(type, shortName) })),
        };
    }

    /**
     * @param {Map} values normalized values by parameter id
     * @returns a copy with those values applied
     */
    withValues(values) {
        return new InstrumentParameters(this.parameters.map((p) => values.has(p.id) ? { ...p, normalized_value: values.get(p.id) } : p));
    }
}
