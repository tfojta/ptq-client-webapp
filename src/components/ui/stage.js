import React, { useState } from 'react';
import * as PtqApi from '../api/pqtApi';
import { isOn } from '../domain/parameters';
import { useBackButton } from '../utils/backButton';
import { useInstrumentContext } from '../utils/instrumentContext';
import { Led, MiniPresets, Param, StepParam, Track, useEditor, useParameter } from './controls';
import { Icon } from './icons';

/**
 * The lower part of Pianoteq: volume, condition, and all what goes from the action to the effects
 */
const Condition = () => {
    const [param, setValue] = useParameter("condition");
    const edit = useEditor();
    if (!param) {
        return null;
    }
    return (
        <div className="condition">
            <button onClick={() => edit(param.id, "Condition")}>Condition <b>{param.text}</b></button>
            <div className="condition-scale"><span>Mint</span><Track label="Condition" className="ticks" value={param.normalized_value} text={param.text} onChange={setValue} /><span>Worn</span></div>
        </div>
    );
}

export const Center = ({ onOpen }) => {
    const [ctx] = useInstrumentContext();
    return (
        <div className="center">
            <p className="nameplate">{(ctx.ptqInfo.current_preset || {}).instrument}</p>
            <Param id="volume" label="Volume" />
            <Param id="dynamics" label="Dynamics" />
            <button className="pill slate" onClick={() => onOpen("mics")}><Icon name="mic" /> Mics &amp; Mix</button>
            <Condition />
        </div>
    );
}

const Box = ({ title, children }) => <fieldset className="box"><legend>{title}</legend>{children}</fieldset>;

const Action = () => (
    <>
        <Param id="damper_position" label="Damper position" />
        <Param id="damping_duration" label="Damping duration" />
        <Param id="last_damper" label="Last damper" />
        <Param id="mute" label="Mute" />
        <Param id="damper_noise" label="Damper noise" />
        <Param id="key_release_noise" label="Key release noise" />
        <Param id="pedal_noise" label="Pedal noise" />
    </>
);

const MalletBounce = () => (
    <>
        <Param id="bounce_delay" label="Initial delay" />
        <Param id="bounce_sync" label="Sync" />
        <Param id="bounce_velocity_sensitivity" label="Vel. sensitivity" />
        <Param id="bounce_delay_loss" label="Delay loss" />
        <Param id="bounce_velocity_loss" label="Velocity loss" />
        <Param id="bounce_humanization" label="Humanization" />
    </>
);

const Equalizer = () => (
    <>
        <MiniPresets type="equ" title="Equalizer presets" />
        <p className="hint">Pianoteq does not share its curve, but you can choose one here and turn it on or off.</p>
    </>
);

const Velocity = () => (
    <>
        <MiniPresets type="vel" title="Velocity curves" />
        <Param id="velocity_offset" label="Velocity offset" />
        <p className="hint">Choose the curve that fits your keyboard.</p>
    </>
);

const NoteEffects = () => (
    <>
        <Box title="Modulation">
            <Param id="nfx_lfo_rate" label="Rate" />
            <Param id="nfx_onset_duration" label="Onset duration" />
            <Param id="nfx_lfo_shape" label="Shape" />
            <Param id="nfx_lfo_skew" label="Skew" />
            <Param id="nfx_lfo_phase" label="Phase" />
            <Param id="nfx_lfo_phase_locked" label="Lock phase" />
        </Box>
        <Box title="Vibrato">
            <Param id="nfx_vibrato" label="Depth" />
            <Param id="nfx_vibrato_offset" label="Offset" />
        </Box>
        <Box title="Tremolo">
            <Param id="nfx_tremolo_depth" label="Depth" />
            <Param id="nfx_tremolo_phase" label="Relative phase" />
        </Box>
        <Param id="attack_envelope" label="Attack envelope" />
        <Param id="smear" label="Smear" />
    </>
);

const EffectSlot = ({ slot }) => {
    const [ctx] = useInstrumentContext();
    const effect = ctx.instrumentParameters.effect(slot);
    return (
        <div className="fx">
            <header><Led param={effect.switchParam} label={`Effect ${slot}, ${effect.name}`} /><h3>{effect.name}</h3><MiniPresets type={`effect${slot}`} title={`Effect ${slot}`} placeholder="Presets" /></header>
            {effect.params.map(({ param, label }) => / type$/.test(label)
                ? <StepParam key={param.id} id={param.id} label={label} steps={8} />
                : <Param key={param.id} id={param.id} label={label} />)}
            {effect.isEmpty && <p className="hint">No effect here. Choose one from the presets above.</p>}
        </div>
    );
}

const Effects = () => {
    const [reverbSwitch] = useParameter("reverb_switch");
    return (
        <>
            {[1, 2, 3].map((slot) => <EffectSlot key={slot} slot={slot} />)}
            <div className="fx">
                <header><Led param={reverbSwitch} label="Reverb" /><h3>Reverb</h3><MiniPresets type="reverb" title="Reverb" placeholder="Presets" /></header>
                <Param id="reverb_mix" label="Mix" />
                <Param id="reverb_duration" label="Duration" />
                <Param id="reverb_tone" label="Tone" />
                <Param id="reverb_highpass_cutoff" label="Low cut" />
                <Param id="reverb_early_reflections" label="Tail / early refl." />
                <Param id="room_dimensions" label="Room size" />
                <Param id="reverb_pre_delay" label="Pre-delay" />
            </div>
            <Param id="post_effect_gain" label="fx gain" />
        </>
    );
}

//Only for Pianoteq 8, as v9 has no output mode anymore
const OutputMode = () => {
    const [ctx, dispatch] = useInstrumentContext();
    const param = ctx.instrumentParameters.byId("output_mode");
    if (!param) {
        return null;
    }
    const modes = Array.from(new Set([param.text, "Microphones", "Binaural", "Sterophonic", "Monophonic"]));
    return (
        <label className="param"><span className="name">Output mode</span>
            <select value={param.text} onChange={(e) => PtqApi.setParameterAsText(e.target.value, param, dispatch)}>{modes.map((m) => <option key={m}>{m}</option>)}</select>
        </label>
    );
}

const Microphone = ({ number }) => {
    const [param] = useParameter(`mic_${number}_mic_switch`);
    const [isOpen, setOpen] = useState(false);
    const id = (name) => `mic_${number}_${name}`;
    if (!param) {
        return null;
    }
    return (
        <div className={`fx ${isOn(param) ? "" : "off"}`}>
            <header>
                <Led param={param} label={`Microphone ${number}`} /><h3>Mic {number}</h3>
                <button className="chip" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>Position</button>
            </header>
            <Param id={id("bus_1_volume")} label="Level" />
            <Param id={id("bus_1_pan")} label="Pan" />
            {isOpen && <>
                <Param id={id("x")} label="X" />
                <Param id={id("y")} label="Y" />
                <Param id={id("z")} label="Height" />
                <Param id={id("azimuth")} label="Azimuth" />
                <Param id={id("elevation")} label="Elevation" />
            </>}
        </div>
    );
}

const Mics = () => {
    const [ctx] = useInstrumentContext();
    const [withAll, setWithAll] = useState(false);
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => ctx.instrumentParameters.byId(`mic_${n}_mic_switch`));
    const shown = numbers.filter((n) => withAll || isOn(ctx.instrumentParameters.byId(`mic_${n}_mic_switch`)));
    return (
        <>
            <MiniPresets type="mic" title="Microphone setups" />
            <OutputMode />
            <Param id="stereo_width" label="Stereo width" />
            <Param id="lid" label="Lid" />
            <Param id="lid_position" label="Lid position" />
            <Param id="sound_speed" label="Sound speed" />
            <Param id="wall_distance" label="Wall distance" />
            {shown.map((n) => <Microphone key={n} number={n} />)}
            {shown.length < numbers.length && <button className="pill wide" onClick={() => setWithAll(true)}>Show all {numbers.length} microphones</button>}
            <Box title="Limiter">
                <Param id="limiter_switch" label="Limiter" />
                <Param id="limiter_threshold" label="Threshold" />
                <Param id="limiter_sharpness" label="Sharpness" />
                <Param id="limiter_gain" label="Gain" />
            </Box>
        </>
    );
}

const sections = {
    action: { title: "Action", View: Action },
    bounce: { title: "Mallet bounce", View: MalletBounce, switchId: "bounce_switch" },
    equalizer: { title: "Equalizer", View: Equalizer, switchId: "equalizer_switch" },
    noteEffects: { title: "Note effects", View: NoteEffects, requires: "nfx_lfo_rate" },
    effects: { title: "Effects", View: Effects },
    velocity: { title: "Velocity", View: Velocity },
    mics: { title: "Mics & Mix", View: Mics },
};

export const Rack = ({ open, onOpen }) => {
    const [ctx] = useInstrumentContext();
    const params = ctx.instrumentParameters;
    useBackButton(() => onOpen(null), Boolean(open));
    if (open) {
        const { title, View, switchId } = sections[open];
        return (
            <section className="rack open" aria-label={title}>
                <header><Led param={switchId && params.byId(switchId)} label={title} /><h2>{title}</h2><button className="round" title={`Close ${title}`} onClick={() => onOpen(null)}><Icon name="close" /></button></header>
                <div className="rack-body"><View /></div>
            </section>
        );
    }
    const effects = [1, 2, 3].map((slot) => params.effect(slot));
    const reverb = params.byId("reverb_switch");
    return (
        <div>
            <div className="rack">
                {Object.entries(sections).filter(([key, s]) => key !== "mics" && (!s.requires || params.byId(s.requires))).map(([key, s]) => (
                    <div key={key} className="rack-item"><button onClick={() => onOpen(key)}>{s.title}</button><Led param={s.switchId && params.byId(s.switchId)} label={s.title} /></div>
                ))}
            </div>
            <button className="pill dark fx-strip" onClick={() => onOpen("effects")} aria-label="Open the effects">
                {effects.map((e, i) => <span key={i} className={!e.isEmpty && isOn(e.switchParam) ? "on" : ""}>{e.name}</span>)}
                <span className={isOn(reverb) ? "on" : ""}>Reverb</span>
            </button>
        </div>
    );
}
