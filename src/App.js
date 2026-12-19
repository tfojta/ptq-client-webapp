import React, { useEffect, useState } from 'react';
import * as PtqApi from './components/api/pqtApi';
import { EditorProvider } from './components/ui/controls';
import { Header, PresetBar, Transport } from './components/ui/header';
import { Keyboard } from './components/ui/keyboard';
import { Soundboard } from './components/ui/soundboard';
import { Center, Rack } from './components/ui/stage';
import { guardLeaving } from './components/utils/backButton';
import { CurrentInstrumentContextProvider, useInstrumentContext } from './components/utils/instrumentContext';

/**
 * Follows what is changed elsewhere, such as in Pianoteq itself or from another phone
 */
function usePolling(isReady) {
  const [ctx, dispatch] = useInstrumentContext();
  const isPlaying = ctx.midiState.is_playing || ctx.midiState.is_recording;

  useEffect(() => {
    if (!isReady) {
      return undefined;
    }
    let timer = null, isStopped = false;
    const poll = async () => {
      if (!document.hidden && !PtqApi.hasPendingValues()) {
        try {
          const [info, midi, params] = await Promise.all([PtqApi.getInfo(), PtqApi.getMidiSequencerState(), PtqApi.getParams()]);
          if (!isStopped && !PtqApi.hasPendingValues()) {
            dispatch({ type: "info", ptqInfo: info });
            dispatch({ type: "setSequencerState", value: midi });
            dispatch({ type: "loadParameters", params, presetModified: info.modified });
          }
          dispatch({ type: "offline", value: false });
        } catch (e) {
          dispatch({ type: "offline", value: true });
        }
      }
      if (!isStopped) {
        timer = setTimeout(poll, isPlaying ? 1000 : 3000);
      }
    };
    timer = setTimeout(poll, 1000);
    return () => { isStopped = true; clearTimeout(timer); };
  }, [isReady, isPlaying, dispatch]);
}

function LeaveWarning() {
  const [isShown, setShown] = useState(false);
  useEffect(() => guardLeaving(() => setShown(true)), []);
  useEffect(() => {
    if (!isShown) {
      return undefined;
    }
    const timer = setTimeout(() => setShown(false), 3000);
    return () => clearTimeout(timer);
  }, [isShown]);
  return isShown ? <p className="toast" role="status">Press Back again to leave</p> : null;
}

/**
 * The colors follow the kind of instrument, as in Pianoteq
 */
function skinFor(preset = {}, instrument = "") {
  if (/clavinet|clavi/i.test(instrument)) {
    return "dark";
  }
  return /electric|percussion|steelpan/i.test(preset.class || "") ? "silver" : "wood";
}

function Instrument() {
  const [ctx, dispatch] = useInstrumentContext();
  const [open, setOpen] = useState(null);
  const isReady = ctx.allInstruments.presets.length > 0;
  usePolling(isReady);

  const instrument = (ctx.ptqInfo.current_preset || {}).instrument;
  const openSection = (key) => {
    setOpen(key);
    if (key) {
      requestAnimationFrame(() => document.querySelector(".rack")?.scrollIntoView?.({ block: "start", behavior: "smooth" }));
    }
  };

  return (
    <div className="app" data-skin={skinFor(ctx.currentPreset, instrument)}>
      <LeaveWarning />
      {isReady && <Transport />}
      <Header />
      {ctx.isOffline && <p className="notice" role="alert">Lost the connection to Pianoteq. Trying again…</p>}
      {isReady && (
        <EditorProvider>
          <PresetBar />
          <main>
            <Soundboard />
            <div className="stage">
              <Center onOpen={openSection} />
              <Rack open={open} onOpen={openSection} />
            </div>
          </main>
          <Keyboard />
        </EditorProvider>
      )}
      {!isReady && !ctx.error && <p className="notice">Connecting to Pianoteq…</p>}
      {ctx.error && (
        <div className="notice" role="alert">
          <p>Pianoteq does not answer. Make sure it was started with <code>--serve 0.0.0.0:8081</code>, or set its address in Options.</p>
          <button className="pill slate" onClick={() => PtqApi.refreshCurrentContext(dispatch)}>Try again</button>
        </div>
      )}
    </div>
  );
}

const App = () => (
  <CurrentInstrumentContextProvider>
    <Instrument />
  </CurrentInstrumentContextProvider>
);

export default App;
