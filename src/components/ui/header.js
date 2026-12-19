import React, { useState } from 'react';
import * as PtqApi from '../api/pqtApi';
import { ApiHelper } from '../api/RestHelper';
import { useInstrumentContext } from '../utils/instrumentContext';
import { Sheet, Track } from './controls';
import { Icon } from './icons';
import { LibrarySheet, SaveSheet } from './library';

const formatTime = (s = 0) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export const Transport = () => {
    const [ctx, dispatch] = useInstrumentContext();
    const [isMetronomeOpen, setMetronomeOpen] = useState(false);
    const { midiState: midi, metronome } = ctx;
    const isRunning = midi.is_playing && !midi.is_paused;
    const progress = midi.duration > 0 ? Math.min(1, midi.position / midi.duration) : 0;

    return (
        <div className="transport">
            <div className="keys">
                <button title="Rewind" onClick={() => PtqApi.rewindMidi(dispatch)}><Icon name="rewind" /></button>
                <button title="Stop" onClick={() => PtqApi.stopMidiRecord(dispatch)}><Icon name="stop" /></button>
                <button title="Record" className={midi.is_recording ? "recording" : "record"} onClick={() => PtqApi.recordMidi(dispatch)}><Icon name="record" /></button>
                <button title={isRunning ? "Pause" : "Play"} onClick={() => (isRunning ? PtqApi.pauseMidi : PtqApi.playMidi)(dispatch)}><Icon name={isRunning ? "pause" : "play"} /></button>
            </div>
            <div className="song">
                <span className="song-name">{midi.is_recording ? "Recording" : midi.name}</span>
                <span className="time">{formatTime(midi.position)}</span>
                <i style={{ width: `${progress * 100}%` }} />
            </div>
            <div className="keys">
                <button title="Metronome" className={metronome.enabled ? "active" : ""} onClick={() => setMetronomeOpen(true)}><Icon name="metronome" /> {metronome.bpm}</button>
            </div>
            {isMetronomeOpen && <MetronomeSheet onClose={() => setMetronomeOpen(false)} />}
        </div>
    );
}

const timeSignatures = ["1/1", "2/2", "2/4", "3/4", "4/4", "5/4", "3/8", "6/8", "7/8", "9/8", "12/8"];
const bpmRange = { min: 24, max: 360 };
const volumeRange = { min: -35, max: 20 };
const toPosition = (v, { min, max }) => Math.min(1, Math.max(0, (v - min) / (max - min)));
const fromPosition = (p, { min, max }) => Math.round(min + p * (max - min));

const MetronomeSheet = ({ onClose }) => {
    const [ctx, dispatch] = useInstrumentContext();
    const { metronome } = ctx;
    const set = (changes) => PtqApi.setMetronome({ ...metronome, ...changes }, dispatch);

    return (
        <Sheet title="Metronome" onClose={onClose}>
            <div className="bpm">
                <button className="round" title="Slower" onClick={() => set({ bpm: Math.max(bpmRange.min, metronome.bpm - 1) })}>−</button>
                <div><strong>{metronome.bpm}</strong><span>{metronome.tempoAsText}</span></div>
                <button className="round" title="Faster" onClick={() => set({ bpm: Math.min(bpmRange.max, metronome.bpm + 1) })}>+</button>
            </div>
            <div className="param"><span className="name">Tempo</span><Track label="Tempo" value={toPosition(metronome.bpm, bpmRange)} text={`${metronome.bpm} bpm`} onChange={(p) => set({ bpm: fromPosition(p, bpmRange) })} /><span className="value">{metronome.bpm} bpm</span></div>
            <div className="param"><span className="name">Volume</span><Track label="Metronome volume" value={toPosition(metronome.volume_db, volumeRange)} text={`${metronome.volume_db} dB`} onChange={(p) => set({ volume_db: fromPosition(p, volumeRange) })} /><span className="value">{metronome.volume_db} dB</span></div>
            <div className="row spread">
                <label>Time <select value={metronome.timesig} onChange={(e) => set({ timesig: e.target.value })}>{timeSignatures.map((t) => <option key={t}>{t}</option>)}</select></label>
                <label><input type="checkbox" checked={metronome.accentuate} onChange={(e) => set({ accentuate: e.target.checked })} /> Accent first beat</label>
            </div>
            <button className="pill wide" onClick={() => set({ enabled: !metronome.enabled })}><Icon name={metronome.enabled ? "stop" : "play"} /> {metronome.enabled ? "Stop" : "Start"}</button>
        </Sheet>
    );
}

const SettingsSheet = ({ onClose }) => {
    const [ctx, dispatch] = useInstrumentContext();
    const [url, setUrl] = useState(window.localStorage.getItem("ptqUrl") || "");
    const save = (e) => {
        e.preventDefault();
        if (url.trim()) {
            window.localStorage.setItem("ptqUrl", url.trim());
            ApiHelper.setApiBaseUrl(url.trim());
            PtqApi.refreshCurrentContext(dispatch);
            onClose();
        } else {
            //Back to the default address, which is only computed when the page loads
            window.localStorage.removeItem("ptqUrl");
            window.location.reload();
        }
    };
    return (
        <Sheet title="Options" onClose={onClose}>
            <form onSubmit={save} className="form">
                <label htmlFor="ptq-url">Pianoteq address</label>
                <input id="ptq-url" type="url" inputMode="url" value={url} placeholder={`http://${window.location.hostname}:8081/jsonrpc`} onChange={(e) => setUrl(e.target.value)} />
                <small>Leave empty when Pianoteq runs on the computer serving this page.</small>
                <button className="pill wide" type="submit">Connect</button>
            </form>
            <dl className="about">
                <dt>Pianoteq</dt><dd>{ctx.ptqInfo.version || "Not connected"}</dd>
                <dt>This app</dt><dd>{process.env.REACT_APP_appVersion}</dd>
            </dl>
        </Sheet>
    );
}

export const Header = () => {
    const [ctx] = useInstrumentContext();
    const [isOpen, setOpen] = useState(false);
    return (
        <div className="brand">
            <h1>PIANO<span>TEQ</span> <b>{(ctx.ptqInfo.version || "").split(".")[0] || "–"}</b> <small>remote</small></h1>
            <button className="pill dark" onClick={() => setOpen(true)}>Options</button>
            {isOpen && <SettingsSheet onClose={() => setOpen(false)} />}
        </div>
    );
}

export const PresetBar = () => {
    const [ctx, dispatch] = useInstrumentContext();
    const [sheet, setSheet] = useState(null);
    const info = ctx.ptqInfo;
    const preset = info.current_preset || {};
    const run = (command) => () => command(dispatch).catch(() => dispatch({ type: "offline", value: true }));
    const tool = (title, icon, command) => <button title={title} onClick={run(command)}><Icon name={icon} /></button>;

    return (
        <div className="bars">
            <div className="bar preset-bar">
                <button title="Previous preset" onClick={run(PtqApi.loadPreviousPreset)}><Icon name="prev" /></button>
                <button className="preset-name" title="Choose a preset of this instrument" onClick={() => setSheet("presets")}><span>{preset.name}</span>{info.modified && <em> (modified)</em>}</button>
                <button title="Next preset" onClick={run(PtqApi.loadNextPreset)}><Icon name="next" /></button>
            </div>
            <div className="bar toolbar">
                <button title="Presets" onClick={() => setSheet("library")}><Icon name="library" /></button>
                <button title="Save preset" onClick={() => setSheet("save")}><Icon name="save" /></button>
                {tool("Reset to the saved preset", "reset", PtqApi.reloadInstrumentAndItsParameters)}
                {tool("Randomize", "random", PtqApi.randomize)}
                {tool("Undo", "undo", PtqApi.undo)}
                {tool("Redo", "redo", PtqApi.redo)}
                <button title="Switch between A and B" className="ab" onClick={run(PtqApi.switchAB)}>A/B</button>
                <button title="Copy the current sound to the other side" className="ab" onClick={run(PtqApi.copyAB)}>A=B</button>
            </div>
            {sheet === "presets" && <LibrarySheet startAtInstrument={preset.instrument} onClose={() => setSheet(null)} />}
            {sheet === "library" && <LibrarySheet onClose={() => setSheet(null)} />}
            {sheet === "save" && <SaveSheet onClose={() => setSheet(null)} />}
        </div>
    );
}
