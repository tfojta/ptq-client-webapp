import React, { useLayoutEffect, useRef, useState } from 'react';
import * as PtqApi from '../api/pqtApi';
import { useInstrumentContext } from '../utils/instrumentContext';
import { Sheet } from './controls';
import { Icon } from './icons';
import { InstrumentImage } from './picture';

const maxFound = 60;
const isOwned = (preset) => preset.license_status === "ok";

const PresetList = ({ presets, current, onSelect, showInstrument = false }) => (
    <ul className="preset-list">
        {presets.map((p, i) => {
            const isCurrent = p.name === current.name && p.bank === (current.bank || "");
            return (
                <li key={`${p.bank}/${p.name}/${i}`}>
                    <button className={isCurrent ? "current" : ""} aria-current={isCurrent} onClick={() => onSelect(p)}>
                        <b>{p.name}</b><small>{[showInstrument ? p.instr : p.bank, isOwned(p) ? "" : "Demo"].filter(Boolean).join(" · ")}</small>
                    </button>
                </li>
            );
        })}
    </ul>
);

const FolderList = ({ folders, current, onOpen }) => (
    <ul className="folder-list">
        {folders.map((f) => {
            const isCurrent = !f.bank && f.name === current.instrument;
            return (
                <li key={f.key}>
                    <button className={isCurrent ? "current" : ""} aria-current={isCurrent} onClick={() => onOpen(f.key)}>
                        <span className="thumb">{f.bank ? <Icon name="save" /> : <InstrumentImage instr={f.name} license={f.presets[0].license} className={f.className} fallback={<Icon name="library" />} />}</span>
                        <b>{f.name}</b>
                        <small>{f.presets.some(isOwned) ? "" : "Demo · "}{f.presets.length}</small>
                        <Icon name="next" />
                    </button>
                </li>
            );
        })}
    </ul>
);

/**
 * First the instruments, and the banks of the user, then the presets of the chosen one.
 * @param {String} startAtInstrument to directly show the presets of this instrument
 */
export const LibrarySheet = ({ onClose, startAtInstrument }) => {
    const [ctx, dispatch] = useInstrumentContext();
    const current = ctx.ptqInfo.current_preset || {};
    const all = ctx.allInstruments.presets;
    const [search, setSearch] = useState("");
    const [withDemos, setWithDemos] = useState(window.localStorage.getItem("withDemos") === "true");
    const [openKey, setOpenKey] = useState(startAtInstrument && all.some((p) => p.instr === startAtInstrument) ? `instr:${startAtInstrument}` : null);
    const content = useRef(null);
    const listPosition = useRef(null);

    const folders = new Map();
    const addTo = (key, details, preset) => {
        if (!folders.has(key)) {
            folders.set(key, { key, ...details, presets: [] });
        }
        folders.get(key).presets.push(preset);
    };
    //The presets of the open folder are all shown, so that a demo that is playing can be found back
    all.filter((p) => withDemos || isOwned(p) || openKey === `instr:${p.instr}` || openKey === `bank:${p.bank}`).forEach((p) => {
        if (p.bank) {
            addTo(`bank:${p.bank}`, { name: p.bank, bank: true }, p);
        }
        addTo(`instr:${p.instr}`, { name: p.instr, className: p.class }, p);
    });
    const open = folders.get(openKey);
    const list = Array.from(folders.values());
    const classNames = Array.from(new Set(list.filter((f) => !f.bank).map((f) => f.className)));

    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = (text) => words.every((w) => text.toLowerCase().includes(w));
    const foundFolders = words.length > 0 && !open ? list.filter((f) => matches(f.name)) : [];
    const foundPresets = words.length > 0 && !open ? all.filter((p) => (withDemos || isOwned(p)) && matches(`${p.name} ${p.instr} ${p.bank}`)) : [];

    //Back to the same place in the list of instruments, or at first to the current one
    useLayoutEffect(() => {
        const scroller = content.current.parentElement;
        if (openKey) {
            scroller.scrollTop = 0;
        } else if (listPosition.current !== null) {
            scroller.scrollTop = listPosition.current;
        } else {
            const item = content.current.querySelector(".folder-list .current");
            if (item && item.scrollIntoView) item.scrollIntoView({ block: "center" });
        }
    }, [openKey]);

    const go = (key) => {
        if (key) {
            listPosition.current = words.length > 0 ? 0 : content.current.parentElement.scrollTop;
        }
        setSearch("");
        setOpenKey(key);
    };
    const load = (p) => {
        onClose();
        PtqApi.loadPreset({ name: p.name, bank: p.bank, dispatch }).catch(() => dispatch({ type: "offline", value: true }));
    };
    const toggleDemos = (e) => {
        setWithDemos(e.target.checked);
        window.localStorage.setItem("withDemos", e.target.checked);
    };

    const shown = open ? open.presets.filter((p) => matches(`${p.name} ${p.instr}`)) : [];
    const hint = open ? `Search in ${open.name}` : "Search instruments and presets";
    return (
        <Sheet title={open ? open.name : "Instruments"} onClose={onClose} onBack={open ? () => go(null) : null} isNested={listPosition.current !== null} className="library">
            <div ref={content}>
                {(!open || open.presets.length > 8) && (
                    <div className="filters">
                        <input type="search" className="search" placeholder={hint} aria-label={hint} value={search} onChange={(e) => { setSearch(e.target.value); content.current.parentElement.scrollTop = 0; }} />
                    </div>
                )}
                {open && shown.length > 0 && <PresetList presets={shown} current={current} onSelect={load} showInstrument={open.bank} />}

                {!open && words.length === 0 && <>
                    {list.some((f) => f.bank) && <section><h3>My banks</h3><FolderList folders={list.filter((f) => f.bank)} current={current} onOpen={go} /></section>}
                    {classNames.map((c) => <section key={c}><h3>{c}</h3><FolderList folders={list.filter((f) => !f.bank && f.className === c)} current={current} onOpen={go} /></section>)}
                </>}

                {foundFolders.length > 0 && <section><h3>Instruments</h3><FolderList folders={foundFolders} current={current} onOpen={go} /></section>}
                {foundPresets.length > 0 && <section>
                    <h3>Presets</h3>
                    <PresetList presets={foundPresets.slice(0, maxFound)} current={current} onSelect={load} showInstrument />
                    {foundPresets.length > maxFound && <p className="empty">{foundPresets.length - maxFound} more. Type another word to narrow it down.</p>}
                </section>}
                {words.length > 0 && shown.length + foundFolders.length + foundPresets.length === 0 && <p className="empty">Nothing matches “{search}”.{!open && !withDemos && " It could be a demo instrument."}</p>}

                {!open && all.some((p) => !isOwned(p)) && <label className="demos"><input type="checkbox" checked={withDemos} onChange={toggleDemos} /> Show demo instruments</label>}
            </div>
        </Sheet>
    );
}

export const SaveSheet = ({ onClose }) => {
    const [ctx, dispatch] = useInstrumentContext();
    const current = ctx.ptqInfo.current_preset || {};
    const banks = Array.from(new Set(["My Presets", ...ctx.allInstruments.banks.filter(Boolean)]));
    const [name, setName] = useState(current.name || "");
    const [bank, setBank] = useState(current.bank || "My Presets");
    const [error, setError] = useState(null);
    const exists = ctx.allInstruments.presets.some((p) => p.name === name.trim() && p.bank === bank.trim());

    const save = async (e) => {
        e.preventDefault();
        try {
            await PtqApi.savePreset({ name: name.trim(), bank: bank.trim(), dispatch });
            onClose();
        } catch (err) {
            setError(err.message || "Pianoteq could not save this preset.");
        }
    };
    return (
        <Sheet title="Save preset" onClose={onClose}>
            <form className="form" onSubmit={save}>
                <label htmlFor="save-name">Name</label>
                <input id="save-name" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
                <label htmlFor="save-bank">Bank</label>
                <input id="save-bank" required list="banks" value={bank} onChange={(e) => setBank(e.target.value)} autoComplete="off" />
                <datalist id="banks">{banks.map((b) => <option key={b} value={b} />)}</datalist>
                {exists && <p className="warning">“{name.trim()}” already exists in this bank and will be replaced.</p>}
                {error && <p className="warning" role="alert">{error}</p>}
                <button className="pill wide" type="submit">{exists ? "Replace preset" : "Save preset"}</button>
            </form>
        </Sheet>
    );
}
