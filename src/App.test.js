import { render, screen } from '@testing-library/react';
import App from './App';
import { InstrumentParameters } from './components/domain/parameters';
import { isVersion, versionIsSupported } from './components/utils/util';
import v8Response from '../doc/pianoteq-api/8.0.0/getParameters.json';
import v8StageResponse from '../doc/pianoteq-api/8.0.0/getParameters-stage.json';
import v9Response from '../doc/pianoteq-api/9.2.2/getParameters.json';

const paramsOf = (response) => response.result || response;
const v8 = paramsOf(v8Response);
const v8Stage = paramsOf(v8StageResponse);
const v9 = paramsOf(v9Response);

const getterNames = Object.entries(Object.getOwnPropertyDescriptors(InstrumentParameters.prototype))
  .filter(([name, descriptor]) => descriptor.get && name !== "isLidOff")
  .map(([name]) => name);
const missing = (params) => {
  const parameters = new InstrumentParameters(params);
  return getterNames.filter((name) => !parameters[name]);
};

function mockPianoteq(version, params) {
  const preset = { name: "Test preset", instr: "Test piano", bank: "", class: "Acoustic Piano", collection: "Acoustic Piano", author: "", comment: "", file: "", license: "", license_status: "ok" };
  const results = {
    getInfo: [{ version, modified: false, current_preset: { name: preset.name, instrument: preset.instr, bank: "", author: "", comment: "" } }],
    getParameters: params,
    getListOfPresets: [preset],
    getMetronome: [{ accentuate: true, bpm: 120, enabled: false, timesig: "4/4", volume_db: 0 }],
    getSequencerInfo: [{ is_paused: false, is_playing: false, is_recording: false, name: "", path: "", position: 0, duration: 0 }],
  };
  global.fetch = jest.fn(async (url, options) => {
    const { method } = JSON.parse(options.body);
    const body = { id: 1, jsonrpc: "2.0", result: results[method] };
    return { ok: true, status: 200, statusText: "OK", headers: new Headers({ "Content-Type": "application/json" }), json: async () => body, text: async () => JSON.stringify(body) };
  });
}

beforeEach(() => {
  window.scroll = jest.fn();
  //Not provided by jsdom
  window.matchMedia = (query) => ({ matches: false, media: query, addListener: () => { }, removeListener: () => { } });
});

test('only parameters removed from v9 are missing', () => {
  expect(missing(v9)).toEqual(["outputMode", "eq1Frequency3", "eq1Gain3", "eq2Frequency3", "eq2Gain3"]);
});

test('only the v9 filter types are missing from v8', () => {
  expect(missing(v8)).toEqual(["eq1Type1", "eq1Type2", "eq2Type1", "eq2Type2"]);
});

test('parameters keep the id Pianoteq expects when setting a value', () => {
  expect(new InstrumentParameters(v8).lidPosition.id).toBe("Lid Position");
  expect(new InstrumentParameters(v9).lidPosition.id).toBe("lid_position");
});

test('equalizer bands follow the layout of each version', () => {
  expect(new InstrumentParameters(v8).eq1Frequency2.id).toBe("Effect[2].Param[4]");
  expect(new InstrumentParameters(v9).eq1Frequency2.id).toBe("effect_2_param_5");
  expect(new InstrumentParameters(v9).eq1Type1.id).toBe("effect_2_param_4");
});

test('a slot holding another type of effect is not shown as an equalizer', () => {
  const withTremolo = v9.map((p) => p.id === "effect_3_param_1" ? { ...p, name: "Eff 3 TremRate", text: "5.00", unit: "Hz" } : p);
  expect(new InstrumentParameters(withTremolo).eq2Frequency1).toBeUndefined();
  expect(new InstrumentParameters(withTremolo).eq1Frequency1).toBeDefined();
});

test('parameter index is its position, as the reducer relies on it', () => {
  [v8, v9].forEach((params) => params.forEach((p, i) => expect(p.index).toBe(i)));
});

test('versions are compared numerically', () => {
  expect(versionIsSupported("8.0.0", "9.2.2")).toBe(true);
  expect(versionIsSupported("8.0.0", "10.0.0")).toBe(true);
  expect(versionIsSupported("8.0.0", "7.5.4")).toBe(false);
  expect(versionIsSupported("7.5.3", "7.5.3")).toBe(true);
  expect(isVersion("10.0.0", "1.0.0")).toBe(false);
});

test.each([["8.0.0", v8, true, 3], ["8.0.0", v8Stage, true, 3], ["9.2.2", v9, false, 2]])('renders with Pianoteq %s', async (version, params, hasModes, bands) => {
  mockPianoteq(version, params);
  render(<App />);
  expect(await screen.findByText("Piano Sound")).toBeInTheDocument();
  expect(screen.queryByText("Modes:") !== null).toBe(hasModes);
  expect(screen.queryAllByText("Band 3")).toHaveLength(bands === 3 ? 2 : 0);
  expect(screen.getByText("Note effects")).toBeInTheDocument();
});
