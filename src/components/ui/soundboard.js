import React, { useState } from 'react';
import { valueWithUnit } from '../domain/parameters';
import { useBackButton } from '../utils/backButton';
import { useInstrumentContext } from '../utils/instrumentContext';
import { MiniPresets, Param, sliderKeys, useDrag, useEditor, useParameter } from './controls';
import { Icon } from './icons';
import { InstrumentImage } from './picture';

/**
 * The upper part of Pianoteq: Tuning, Voicing and Design
 */
//Pianoteq provides every parameter for every instrument, but only shows the relevant ones
const useIsElectric = () => {
    const [ctx] = useInstrumentContext();
    return /electric/i.test((ctx.currentPreset || {}).class || "");
}

const DecayGraph = () => {
    const [param] = useParameter("direct_sound");
    if (!param) {
        return null;
    }
    const end = 40 + param.normalized_value * 110;
    return (
        <svg className="graph decay" viewBox="0 0 240 90" aria-hidden="true">
            <path d="M14 4V80H232" className="axis" />
            <path d="M20 80 24 30Q120 44 178 58L196 80Z" className="fill" />
            <path d={`M20 80 24 8L${24 + end} 80Z`} className="fill" />
            <text x="120" y="76">Time</text>
            <text x="9" y="44" transform="rotate(-90 9 44)">Level</text>
        </svg>
    );
}

const Tuning = () => (
    <section className="panel" aria-label="Tuning">
        <h2>Tuning</h2>
        <MiniPresets type="tuning" title="Temperament" />
        <Param stacked id="diapason" label="Diapason" />
        <Param stacked id="unison" label="Unison width" />
        <Param stacked id="octave_stretching" label="Octave stretching" />
        <Param stacked id="direct_sound" label="Direct sound duration" />
        <DecayGraph />
    </section>
);

const ProfileHandle = ({ number }) => {
    const [param, setValue] = useParameter(`profil_${number}`);
    const edit = useEditor();
    const drag = useDrag({ getValue: () => param.normalized_value, onChange: setValue, vertical: true });
    if (!param) {
        return null;
    }
    const label = `Spectrum profile ${number}`;
    return (
        <div className="overtone" data-track="">
            <button role="slider" aria-orientation="vertical" aria-label={label} aria-valuemin={0} aria-valuemax={1} aria-valuenow={Number(param.normalized_value.toFixed(3))} aria-valuetext={valueWithUnit(param)}
                style={{ bottom: `${param.normalized_value * 100}%` }} onKeyDown={sliderKeys(param.normalized_value, setValue)} onDoubleClick={() => edit(param.id, label)} {...drag}><i>{number}</i></button>
        </div>
    );
}

const SpectrumProfile = () => {
    const [param] = useParameter("profil_1");
    if (!param) {
        return null;
    }
    return (
        <div className="profile">
            <h3>Spectrum profile</h3>
            <div className="scale" aria-hidden="true"><span>+</span><span>0</span><span>−</span></div>
            <div className="overtones">{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <ProfileHandle key={n} number={n} />)}</div>
        </div>
    );
}

const Voicing = () => {
    const isElectric = useIsElectric();
    return (
    <section className="panel" aria-label="Voicing">
        <h2>Voicing</h2>
        <Param stacked id="hammer_hardness" label="Hammer hardness" />
        <div className="triple">
            <Param stacked id="hammer_hardness_piano" label="piano" />
            <Param stacked id="hammer_hardness_mezzo" label="mezzo" />
            <Param stacked id="hammer_hardness_forte" label="forte" />
        </div>
        <SpectrumProfile />
        <Param id="hammer_noise" label="Hammer noise" />
        {isElectric ? <>
            <Param id="pickup_symmetry" label="Pickup symmetry" />
            <Param id="pickup_distance" label="Pickup distance" />
        </> : <>
            <Param id="hammer_tone" label="Hammer tone" />
            <Param id="soft_level" label="Soft pedal" />
        </>}
    </section>
    );
}

/**
 * The soundboard impedance: up and down for the level, left and right for the cutoff, and its slope beyond
 */
const ImpedancePad = () => {
    const [impedance, setImpedance] = useParameter("impedance");
    const [cutoff, setCutoff] = useParameter("impedance_cutoff");
    const [slope] = useParameter("q_factor");
    const moveX = useDrag({ getValue: () => cutoff.normalized_value, onChange: setCutoff });
    const moveY = useDrag({ getValue: () => impedance.normalized_value, onChange: setImpedance, vertical: true });
    if (!impedance || !cutoff) {
        return null;
    }
    const x = cutoff.normalized_value * 240;
    const y = (1 - impedance.normalized_value) * 110;
    const run = 100 - (slope ? slope.normalized_value : 0.5) * 80;
    const fall = `${x} ${y} ${x + run * (110 - y) / 110} 110`;
    const both = (name) => (e) => { moveX[name](e); moveY[name](e); };
    return (
        <div className="pad" data-track="">
            <svg className="graph" viewBox="0 0 240 110" preserveAspectRatio="none" aria-hidden="true">
                <path d={`M0 110V${y}L${fall}Z`} className="fill" />
                <path d={`M0 55H240M${x} 0V110`} className="guide" />
                <polyline points={`0 ${y} ${fall}`} className="dotted" />
            </svg>
            <span className="pad-y">Decay</span><span className="pad-x">Freq</span>
            <div className="pad-handle" style={{ left: `${cutoff.normalized_value * 100}%`, top: `${(1 - impedance.normalized_value) * 100}%` }}
                onPointerDown={both("onPointerDown")}
                onPointerMove={both("onPointerMove")} onPointerUp={both("onPointerUp")} onPointerCancel={both("onPointerCancel")}><i /></div>
        </div>
    );
}

const Design = () => {
    const isElectric = useIsElectric();
    return (
    <section className="panel" aria-label="Design">
        <h2>Design</h2>
        <ImpedancePad />
        <Param id="impedance" label="Impedance" />
        <Param id="impedance_cutoff" label="Cutoff" />
        <Param id="q_factor" label="Slope" />
        {isElectric ? <Param stacked id="hammer_tine_noise" label="Tine noise" /> : <Param stacked id="string_length" label="String length" />}
        <Param stacked id="strike_point" label="Strike point" />
        <h3>Resonance</h3>
        <div className="double">
            <Param stacked id="sympathetic_resonance" label="symp." />
            <Param stacked id="duplex_scale_resonance" label="duplex" />
        </div>
        <h3>Blooming</h3>
        <div className="double">
            <Param stacked id="blooming_energy" label="energy" />
            <Param stacked id="blooming_inertia" label="inertia" />
        </div>
    </section>
    );
}

const tabs = [["Tuning", Tuning], ["Voicing", Voicing], ["Design", Design]];

/**
 * Shown when there is no picture: an empty stage, with a grand piano for pianos
 */
const DrawnStage = ({ withPiano }) => (
    <svg className="drawn" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
            <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c1c12" /><stop offset="1" stopColor="#8a6038" /></linearGradient>
            <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b98a52" /><stop offset="1" stopColor="#7c5228" /></linearGradient>
        </defs>
        <path d="M-200 0H600V130H-200z" fill="url(#wall)" />
        <path d="M-200 130H600V220H-200z" fill="url(#floor)" />
        <ellipse cx="200" cy="182" rx="150" ry="28" fill="#e2bb80" opacity=".55" />
        {withPiano && <>
            <ellipse cx="204" cy="188" rx="92" ry="9" fill="#3b2410" opacity=".5" />
            <path d="M146 128 222 42q36 0 50 22 12 20 34 20l-14 44z" fill="#17181a" />
            <path d="m156 126 70-76q28 2 40 20 12 18 30 20l-10 36z" fill="#8f5526" />
            <path d="m196 126 24-54" stroke="#0c0c0d" strokeWidth="3" />
            <path d="M122 126H300v24q0 6-8 6H130q-8 0-8-6z" fill="#101113" />
            <path d="M110 138h62v9h-62z" fill="#f4f2ea" /><path d="M108 147h66v7h-66z" fill="#1b1c1f" />
            <path d="M126 154h9l-2 34h-5zM176 154h9l-2 38h-5zM280 154h9l-2 30h-5z" fill="#101113" />
            <path d="M127 187h7v4h-7zM177 191h7v4h-7zM281 183h7v4h-7z" fill="#d2a44c" />
        </>}
    </svg>
);

const InstrumentPicture = ({ onOpen }) => {
    const [ctx] = useInstrumentContext();
    const preset = ctx.currentPreset || {};
    const instr = (ctx.ptqInfo.current_preset || {}).instrument || preset.instr;
    return (
        <button className="picture" aria-expanded={false} aria-label="Show tuning, voicing and design" onClick={onOpen}>
            <InstrumentImage instr={instr} license={preset.license} className={preset.class} fallback={<DrawnStage withPiano={/piano|predecessor/i.test(preset.class || "")} />} />
        </button>
    );
}

/**
 * Folded, it only shows the instrument: nothing can be changed by accident while playing
 */
export const Soundboard = () => {
    const [tab, setTab] = useState("Voicing");
    const [isOpen, setOpen] = useState(window.localStorage.getItem("soundboard") === "open");
    const [wasOpenedNow, setOpenedNow] = useState(false);
    const toggle = (open) => {
        setOpen(open);
        setOpenedNow(open);
        window.localStorage.setItem("soundboard", open ? "open" : "folded");
    };
    useBackButton(() => toggle(false), isOpen && wasOpenedNow);
    if (!isOpen) {
        return <div className="soundboard folded"><InstrumentPicture onOpen={() => toggle(true)} /></div>;
    }
    return (
        <div className="soundboard" data-tab={tab}>
            <div className="tabs">
                <div role="tablist">
                    {tabs.map(([name]) => <button key={name} role="tab" aria-selected={tab === name} onClick={() => setTab(name)}>{name}</button>)}
                </div>
                <button className="fold" title="Hide tuning, voicing and design" aria-expanded={true} onClick={() => toggle(false)}><i><Icon name="fold" /></i></button>
            </div>
            <div className="panels">
                {tabs.map(([name, Panel]) => <div key={name} className={tab === name ? "slot active" : "slot"}><Panel /></div>)}
            </div>
        </div>
    );
}
