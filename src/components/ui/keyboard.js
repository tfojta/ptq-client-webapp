import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { sendMidi } from '../api/pqtApi';
import { Icon } from './icons';

const isBlack = (note) => [1, 3, 6, 8, 10].includes(note % 12);
const noteNames = ["C", "C sharp", "D", "E flat", "E", "F", "F sharp", "G", "A flat", "A", "B flat", "B"];

//The keys keep about the same size on any screen, a wider one shows more octaves
const keyWidth = 27;
const octavesFor = (width) => Math.min(7, Math.max(2, Math.round((width / keyWidth - 1) / 7)));

/**
 * Plays the current sound. As in Pianoteq, the lower a key is touched, the louder it plays.
 */
export const Keyboard = () => {
    const manual = useRef(null);
    const [width, setWidth] = useState(0);
    //The lowest octave when only two are shown, wider keyboards extend it on both sides
    const [position, setPosition] = useState(3);
    const [pressed, setPressed] = useState([]);
    const [sustain, setSustain] = useState(false);
    const pointers = useRef(new Map());

    const update = () => setPressed(Array.from(pointers.current.values()));
    const release = (pointerId) => {
        const note = pointers.current.get(pointerId);
        if (note === undefined) return;
        pointers.current.delete(pointerId);
        if (!Array.from(pointers.current.values()).includes(note)) sendMidi([0x80, note, 0]);
        update();
    };
    const press = (e) => {
        const key = document.elementFromPoint(e.clientX, e.clientY);
        const note = key && key.dataset.note ? Number(key.dataset.note) : undefined;
        if (note === pointers.current.get(e.pointerId)) return;
        release(e.pointerId);
        if (note === undefined) return;
        const box = key.getBoundingClientRect();
        const velocity = Math.round(35 + 80 * Math.min(1, Math.max(0, (e.clientY - box.top) / box.height)));
        pointers.current.set(e.pointerId, note);
        sendMidi([0x90, note, velocity]);
        update();
    };
    const setPedal = (down) => { setSustain(down); sendMidi([0xB0, 64, down ? 127 : 0]); };

    //Never leave a note or the pedal on when leaving the page
    const isSustained = useRef(false);
    isSustained.current = sustain;
    useEffect(() => {
        const held = pointers.current;
        const silence = () => {
            held.forEach((note) => sendMidi([0x80, note, 0]));
            held.clear();
            if (isSustained.current) sendMidi([0xB0, 64, 0]);
        };
        const onHide = () => {
            if (document.hidden) {
                silence();
                setPressed([]);
                setSustain(false);
            }
        };
        document.addEventListener("visibilitychange", onHide);
        return () => { document.removeEventListener("visibilitychange", onHide); silence(); };
    }, []);

    useLayoutEffect(() => {
        const measure = () => setWidth(manual.current.clientWidth);
        measure();
        window.addEventListener("resize", measure);
        return () => window.removeEventListener("resize", measure);
    }, []);

    const octaves = octavesFor(width);
    const shift = Math.floor((octaves - 2) / 2);
    const highest = 8 - octaves;
    const octave = Math.min(highest, Math.max(1, position - shift));
    const setOctave = (value) => setPosition(value + shift);

    const first = 12 * (octave + 1);
    const notes = Array.from({ length: 12 * octaves + 1 }, (_, i) => first + i);
    const whites = notes.filter((n) => !isBlack(n));
    const whiteWidth = 100 / whites.length;
    const height = Math.min(190, Math.max(132, Math.round(5.2 * width / whites.length)));
    const keyProps = (note) => ({ "data-note": note, "aria-label": `${noteNames[note % 12]} ${Math.floor(note / 12) - 1}`, className: `${isBlack(note) ? "black" : "white"} ${pressed.includes(note) ? "down" : ""}` });

    return (
        <div className="keyboard">
            <div className="keyboard-bar">
                <button title="Lower octave" disabled={octave <= 1} onClick={() => setOctave(octave - 1)}><Icon name="prev" /></button>
                <span>C{octave} – C{octave + octaves}</span>
                <button title="Higher octave" disabled={octave >= highest} onClick={() => setOctave(octave + 1)}><Icon name="next" /></button>
                <button className={`pedal ${sustain ? "down" : ""}`} aria-pressed={sustain} onClick={() => setPedal(!sustain)}><i />Sustain</button>
            </div>
            <div className="manual" ref={manual} style={{ height }} onPointerDown={(e) => { if (e.button > 0) return; e.currentTarget.setPointerCapture(e.pointerId); press(e); }}
                onPointerMove={(e) => { if (pointers.current.has(e.pointerId)) press(e); }}
                onPointerUp={(e) => release(e.pointerId)} onPointerCancel={(e) => release(e.pointerId)} onContextMenu={(e) => e.preventDefault()}>
                {whites.map((note) => <div key={note} {...keyProps(note)} />)}
                {notes.filter(isBlack).map((note) => <div key={note} {...keyProps(note)} style={{ left: `${whites.filter((w) => w < note).length * whiteWidth}%`, width: `${whiteWidth * 0.6}%` }} />)}
            </div>
        </div>
    );
}
