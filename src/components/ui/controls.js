import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import * as PtqApi from '../api/pqtApi';
import { isOn, isSwitch, valueWithUnit } from '../domain/parameters';
import { useBackButton } from '../utils/backButton';
import { useInstrumentContext } from '../utils/instrumentContext';
import { Icon } from './icons';

const clamp = (v) => Math.min(1, Math.max(0, v));

/**
 * @returns the requested parameter and a function to set it from its normalized value
 */
export const useParameter = (id) => {
    const [ctx, dispatch] = useInstrumentContext();
    const param = ctx.instrumentParameters.byId(id);
    return [param, (value) => PtqApi.setParameterNormalized(clamp(value), param, dispatch)];
}

/**
 * @param {function} onBack shows an arrow to the previous level
 * @param {boolean} isNested whether the previous level was visited, and is where the Back button of the phone leads
 */
export const Sheet = ({ title, onClose, onBack, isNested = false, children, className = "" }) => {
    const ref = useRef(null);
    useBackButton(onClose);
    useBackButton(onBack, Boolean(onBack) && isNested);
    const close = useRef(onClose);
    close.current = onClose;
    useEffect(() => {
        const opener = document.activeElement;
        const onKey = (e) => { if (e.key === "Escape") close.current(); };
        document.addEventListener("keydown", onKey);
        document.body.classList.add("has-sheet");
        ref.current.focus();
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.classList.remove("has-sheet");
            if (opener && opener.focus) opener.focus({ preventScroll: true });
        };
    }, []);

    return (
        <div className="backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className={`sheet ${className}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
                <header>
                    {onBack && <button className="back" title="Back to the instruments" onClick={onBack}><Icon name="prev" /></button>}
                    <h2>{title}</h2>
                    <button className="round" title="Close" onClick={onClose}><Icon name="close" /></button>
                </header>
                <div className="sheet-body">{children}</div>
            </div>
        </div>
    );
}

const EditorContext = createContext(() => { });
export const useEditor = () => useContext(EditorContext);

/**
 * Provides the bubble used to type an exact value, as a right click does in Pianoteq
 */
export const EditorProvider = ({ children }) => {
    const [edited, setEdited] = useState(null);
    return (
        <EditorContext.Provider value={(id, label) => setEdited({ id, label })}>
            {children}
            {edited && <ValueEditor key={edited.id} {...edited} onClose={() => setEdited(null)} />}
        </EditorContext.Provider>
    );
}

const ValueEditor = ({ id, label, onClose }) => {
    const [, dispatch] = useInstrumentContext();
    const [param, setValue] = useParameter(id);
    const [initial] = useState(param);
    const [text, setText] = useState(null);

    if (!param) {
        return null;
    }
    const submit = async (e) => {
        e.preventDefault();
        if (text !== null && text.trim() !== "") {
            await PtqApi.setParameterAsText(text.trim(), param);
            await PtqApi.refreshInfoAndParams(dispatch);
        }
        onClose();
    };
    const nudge = (delta) => { setText(null); setValue(param.normalized_value + delta); };

    return (
        <Sheet title={label} onClose={onClose} className="bubble">
            <form onSubmit={submit}>
                <div className="row">
                    <button type="button" className="gold" title="Decrease" onClick={() => nudge(-0.01)}>−</button>
                    <label className="field">
                        <input aria-label={label} value={text === null ? param.text : text} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} autoComplete="off" />
                        <span>{param.unit}</span>
                    </label>
                    <button type="button" className="gold" title="Increase" onClick={() => nudge(0.01)}>+</button>
                </div>
                <div className="row end">
                    <button type="button" className="gold" onClick={() => { setText(null); setValue(initial.normalized_value); }}>Back to {valueWithUnit(initial)}</button>
                    <button type="submit" className="gold strong">OK</button>
                </div>
            </form>
        </Sheet>
    );
}

/**
 * Follows the pointer along one axis, or both.
 * With a finger, the value moves relatively to where it was: scrolling the page or touching a slider never changes the sound.
 */
export const useDrag = ({ getValue, onChange, vertical = false }) => {
    const drag = useRef(null);
    return {
        onPointerDown: (e) => {
            if (e.button > 0) return;
            const track = e.currentTarget.querySelector("[data-track]") || e.currentTarget.closest("[data-track]");
            const box = track.getBoundingClientRect();
            drag.current = { x: e.clientX, y: e.clientY, box, value: getValue(), active: false };
            if (e.pointerType === "mouse" && !vertical && box.width > 0) {
                drag.current.value = clamp((e.clientX - box.left) / box.width);
                drag.current.active = true;
                onChange(drag.current.value);
            }
            e.currentTarget.setPointerCapture(e.pointerId);
        },
        onPointerMove: (e) => {
            const d = drag.current;
            if (!d) return;
            const distance = vertical ? d.y - e.clientY : e.clientX - d.x;
            if (!d.active) {
                if (Math.abs(distance) < 4) return;
                d.active = true;
                d.x = e.clientX;
                d.y = e.clientY;
                return;
            }
            onChange(clamp(d.value + distance / (vertical ? d.box.height : d.box.width)));
        },
        onPointerUp: () => { drag.current = null; },
        onPointerCancel: () => { drag.current = null; },
    };
}

export const sliderKeys = (value, onChange) => (e) => {
    const step = { ArrowRight: 0.01, ArrowUp: 0.01, ArrowLeft: -0.01, ArrowDown: -0.01, PageUp: 0.1, PageDown: -0.1 }[e.key];
    const next = e.key === "Home" ? 0 : e.key === "End" ? 1 : step ? clamp(value + step) : null;
    if (next !== null) {
        e.preventDefault();
        onChange(next);
    }
}

export const Track = ({ label, value, text, onChange, className = "", children }) => {
    const drag = useDrag({ getValue: () => value, onChange });
    return (
        <div className={`track ${className}`} role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={1} aria-valuenow={Number(value.toFixed(3))} aria-valuetext={text}
            onKeyDown={sliderKeys(value, onChange)} {...drag}>
            <div className="rail" data-track="">
                {children}
                <div className="knob" style={{ left: `${value * 100}%` }} />
            </div>
        </div>
    );
}

/**
 * Any parameter: a slider, or a switch when Pianoteq says On or Off.
 * Nothing is shown when the current version of Pianoteq does not have it.
 */
export const Param = ({ id, label, stacked = false }) => {
    const [param, setValue] = useParameter(id);
    const edit = useEditor();
    if (!param) {
        return null;
    }
    const name = label || param.name;
    if (isSwitch(param)) {
        return <div className="param switch"><span className="name">{name}</span><Led param={param} label={name} /></div>;
    }
    return (
        <div className={`param ${stacked ? "stacked" : ""}`}>
            <button className="name" onClick={() => edit(param.id, name)}>{name}</button>
            <Track label={name} value={param.normalized_value} text={valueWithUnit(param)} onChange={setValue} />
            <button className="value" title={`Type a value for ${name}`} onClick={() => edit(param.id, name)}>{valueWithUnit(param)}</button>
        </div>
    );
}

/**
 * A choice such as a filter type: Pianoteq only tells the current one, so it is changed step by step
 */
export const StepParam = ({ id, label, steps }) => {
    const [param, setValue] = useParameter(id);
    const index = Math.round(param.normalized_value * (steps - 1));
    const go = (delta) => setValue(((index + delta + steps) % steps) / (steps - 1));
    return (
        <div className="param">
            <span className="name">{label}</span>
            <div className="stepper">
                <button title={`Previous ${label}`} onClick={() => go(-1)}><Icon name="prev" /></button>
                <span>{param.text}</span>
                <button title={`Next ${label}`} onClick={() => go(1)}><Icon name="next" /></button>
            </div>
        </div>
    );
}

export const Led = ({ param, label }) => {
    const [, dispatch] = useInstrumentContext();
    if (!param) {
        return null;
    }
    const on = isOn(param);
    return (
        <button className={`led ${on ? "on" : ""}`} role="switch" aria-checked={on} aria-label={label}
            onClick={(e) => { e.stopPropagation(); PtqApi.setParameterNormalized(on ? 0 : 1, param, dispatch); }}><i /></button>
    );
}

const miniPresetCache = {};

/**
 * Arrows and list to change only a part of the sound, ex: the reverb
 */
export const MiniPresets = ({ type, title, placeholder = title }) => {
    const [ctx, dispatch] = useInstrumentContext();
    const [presets, setPresets] = useState(miniPresetCache[type] || []);
    const [chosen, setChosen] = useState({});
    const [isOpen, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const presetName = ctx.ptqInfo.current_preset && ctx.ptqInfo.current_preset.name;

    useEffect(() => {
        let isMounted = true;
        if (!miniPresetCache[type]) {
            PtqApi.getMiniPresets(type).then((list) => {
                miniPresetCache[type] = list;
                if (isMounted) setPresets(list);
            }).catch(() => { });
        }
        return () => { isMounted = false; };
    }, [type]);

    if (presets.length === 0) {
        return null;
    }
    const fromPianoteq = ((ctx.ptqInfo.current_preset || {}).mini_presets || {})[type];
    const current = (fromPianoteq && (fromPianoteq.name || fromPianoteq)) || (chosen.preset === presetName && chosen.name) || null;
    const index = presets.findIndex((p) => p.name === current);
    const load = (preset) => {
        setChosen({ preset: presetName, name: preset.name });
        PtqApi.loadMiniPreset({ type, name: preset.name, bank: preset.bank, dispatch }).catch(() => dispatch({ type: "offline", value: true }));
    };
    const go = (delta) => load(presets[index < 0 ? (delta > 0 ? 0 : presets.length - 1) : (index + delta + presets.length) % presets.length]);

    return (
        <div className="mini">
            <button title={`Previous ${title}`} onClick={() => go(-1)}><Icon name="prev" /></button>
            <button className="mini-name" onClick={() => setOpen(true)}>{typeof current === "string" ? current : placeholder}</button>
            <button title={`Next ${title}`} onClick={() => go(1)}><Icon name="next" /></button>
            {isOpen && (
                <Sheet title={title} onClose={() => setOpen(false)}>
                    {presets.length > 20 && <input type="search" className="search" placeholder="Search" aria-label={`Search ${title}`} value={search} onChange={(e) => setSearch(e.target.value)} />}
                    <ul className="preset-list">
                        {presets.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())).map((p) => (
                            <li key={`${p.bank}/${p.name}`}><button className={p.name === current ? "current" : ""} onClick={() => { load(p); setOpen(false); }}><b>{p.name}</b><small>{p.bank}</small></button></li>
                        ))}
                    </ul>
                </Sheet>
            )}
        </div>
    );
}
