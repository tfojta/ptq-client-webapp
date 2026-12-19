import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';
import { InstrumentParameters } from './components/domain/parameters';
import { pictureFor } from './components/domain/pictures';
import { isVersion, versionIsSupported } from './components/utils/util';
import v8Response from '../doc/pianoteq-api/8.0.0/getParameters.json';
import v8StageResponse from '../doc/pianoteq-api/8.0.0/getParameters-stage.json';
import v9Response from '../doc/pianoteq-api/9.2.2/getParameters.json';

const paramsOf = (response) => response.result || response;
const v8 = paramsOf(v8Response);
const v8Stage = paramsOf(v8StageResponse);
const v9 = paramsOf(v9Response);

const preset = { name: "Test preset", instr: "Test piano", bank: "", class: "Acoustic Piano", collection: "Acoustic Piano", author: "", comment: "", file: "", license: "", license_status: "ok" };
let calls;

function mockPianoteq(version, params) {
  const state = params.map((p) => ({ ...p }));
  calls = [];
  const results = {
    getInfo: () => [{ version, modified: false, current_preset: { name: preset.name, instrument: preset.instr, bank: "", author: "", comment: "", mini_presets: {} } }],
    getParameters: () => state,
    setParameters: ({ list }) => { list.forEach(({ id, ...values }) => Object.assign(state.find((p) => p.id === id), values)); return null; },
    getListOfPresets: ({ preset_type } = {}) => preset_type ? [{ name: `${preset_type} one`, bank: "" }, { name: `${preset_type} two`, bank: "" }] : [preset, { ...preset, name: "Demo preset", instr: "Demo piano", license_status: "demo" }, { ...preset, name: "My sound", bank: "My Presets" }],
    getMetronome: () => [{ accentuate: true, bpm: 120, enabled: false, timesig: "4/4", volume_db: 0 }],
    getSequencerInfo: () => [{ is_paused: false, is_playing: false, is_recording: false, name: "Song", path: "", position: 0, duration: 0 }],
  };
  global.fetch = jest.fn(async (url, options) => {
    const { method, params: args } = JSON.parse(options.body);
    calls.push({ method, args });
    const body = { id: 1, jsonrpc: "2.0", result: results[method] ? JSON.parse(JSON.stringify(results[method](args))) : null };
    return { ok: true, status: 200, statusText: "OK", headers: new Headers({ "Content-Type": "application/json" }), json: async () => body, text: async () => JSON.stringify(body) };
  });
}
const callsTo = (method) => calls.filter((c) => c.method === method);

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem("soundboard", "open");
});

test('the same id finds the parameter of v8 and v9', () => {
  expect(new InstrumentParameters(v8).byId("lid_position").id).toBe("Lid Position");
  expect(new InstrumentParameters(v9).byId("lid_position").id).toBe("lid_position");
  expect(new InstrumentParameters(v8).byId("impedance_cutoff").id).toBe("Cutoff Freq");
  expect(new InstrumentParameters(v9).byId("output_mode")).toBeUndefined();
});

test('effects are labelled from what Pianoteq calls them', () => {
  const bands = (params) => new InstrumentParameters(params).effect(2).params.map((p) => p.label);
  expect(bands(v8)).toEqual(["1 freq.", "1 gain", "1 Q", "2 freq.", "2 gain", "2 Q", "3 freq.", "3 gain"]);
  expect(bands(v9)).toEqual(["1 freq.", "1 gain", "1 Q", "1 type", "2 freq.", "2 gain", "2 Q", "2 type"]);
  expect(new InstrumentParameters(v9).effect(1).name).toBe("Delay");
});

test('an effect slot can be empty', () => {
  const params = v9.map((p) => /^effect_3_param/.test(p.id) ? { ...p, name: `Eff 3 Param ${p.id.slice(-1)}` } : p);
  expect(new InstrumentParameters(params).effect(3)).toMatchObject({ name: "None", isEmpty: true, params: [] });
});

test('versions are compared numerically', () => {
  expect(versionIsSupported("8.0.0", "10.0.0")).toBe(true);
  expect(versionIsSupported("8.0.0", "7.5.4")).toBe(false);
  expect(versionIsSupported("7.5.3", "7.5.3")).toBe(true);
  expect(isVersion("10.0.0", "1.0.0")).toBe(false);
});

test.each([["8.0.0", v8], ["8.0.0 Stage", v8Stage], ["9.2.2", v9]])('every section opens with Pianoteq %s', async (version, params) => {
  mockPianoteq(version, params);
  render(<App />);
  expect(await screen.findByRole("slider", { name: "Volume" })).toBeInTheDocument();
  for (const title of ["Action", "Mallet bounce", "Equalizer", "Note effects", "Effects", "Velocity", /Mics/]) {
    fireEvent.click(screen.getByRole("button", { name: title }));
    fireEvent.click(await screen.findByTitle(/^Close /));
  }
});

test('a slider sends its position', async () => {
  mockPianoteq("9.2.2", v9);
  render(<App />);
  fireEvent.keyDown(await screen.findByRole("slider", { name: "Volume" }), { key: "End" });
  await waitFor(() => expect(callsTo("setParameters").map((c) => c.args)).toEqual([{ list: [{ id: "volume", normalized_value: 1 }] }]));
  await waitFor(() => expect(screen.getByRole("slider", { name: "Volume" })).toHaveAttribute("aria-valuenow", "1"));
});

test('an exact value can be typed', async () => {
  mockPianoteq("9.2.2", v9);
  render(<App />);
  fireEvent.click(await screen.findByTitle("Type a value for Strike point"));
  fireEvent.change(screen.getByRole("textbox", { name: "Strike point" }), { target: { value: "1/8.6" } });
  fireEvent.click(screen.getByText("OK"));
  await waitFor(() => expect(callsTo("setParameters").map((c) => c.args)).toEqual([{ list: [{ id: "strike_point", text: "1/8.6" }] }]));
});

test('demo presets are hidden until asked for', async () => {
  mockPianoteq("9.2.2", v9);
  render(<App />);
  fireEvent.click(await screen.findByTitle("Presets"));
  expect(screen.queryByText("Demo piano")).toBeNull();
  fireEvent.click(screen.getByLabelText("Show demo instruments"));
  fireEvent.click(screen.getByText("Demo piano"));
  fireEvent.click(screen.getByText("Demo preset"));
  await waitFor(() => expect(callsTo("loadPreset")[0].args).toEqual({ name: "Demo preset", bank: "", preset_type: "full" }));
});

test('a mini preset only changes its part', async () => {
  mockPianoteq("9.2.2", v9);
  render(<App />);
  fireEvent.click(await screen.findByTitle("Next Temperament"));
  await waitFor(() => expect(callsTo("loadPreset")[0].args).toEqual({ name: "tuning one", bank: "", preset_type: "tuning" }));
});

test('tuning, voicing and design are folded behind the instrument, and stay as they were left', async () => {
  window.localStorage.clear();
  mockPianoteq("9.2.2", v9);
  const { unmount } = render(<App />);
  fireEvent.click(await screen.findByLabelText("Show tuning, voicing and design"));
  expect(screen.getByRole("slider", { name: "Hammer noise" })).toBeInTheDocument();
  unmount();
  render(<App />);
  fireEvent.click(await screen.findByTitle("Hide tuning, voicing and design"));
  expect(screen.queryByRole("slider", { name: "Hammer noise" })).toBeNull();
  expect(screen.getByRole("slider", { name: "Volume" })).toBeInTheDocument();
  expect(callsTo("setParameters")).toEqual([]);
});

test('pictures follow the instrument', () => {
  expect(pictureFor({ instr: "Grand Bösendorfer 280VC", license: "Bösendorfer" })).toEqual({ name: "bosendorfer-concert-grand-280vc", kind: "photo" });
  expect(pictureFor({ instr: "NY Steinway Square (1858)", license: "Karsten" }).name).toBe("karsten-collection");
  expect(pictureFor({ instr: "Vintage Tines MKI", license: "Electric", className: "Electric Piano" }).name).toBe("electric-pianos");
  expect(pictureFor({ instr: "F.E. Blanchet Harpsichord (1733)", className: "Piano Predecessor" }).name).toBe("kivir-collection");
  expect(pictureFor({ instr: "Church Bells", className: "Chromatic Percussion" })).toBeNull();
});

test('an instrument is chosen first, then one of its presets', async () => {
  mockPianoteq("9.2.2", v9);
  render(<App />);
  fireEvent.click(await screen.findByTitle("Presets"));
  const sheet = within(screen.getByRole("dialog"));
  expect(sheet.queryByText("My sound")).toBeNull();
  fireEvent.click(sheet.getByText("My Presets"));
  expect(sheet.getByText("My sound")).toBeInTheDocument();
  expect(sheet.queryByText("Test preset")).toBeNull();
  fireEvent.click(sheet.getByTitle("Back to the instruments"));
  fireEvent.click(sheet.getByText("Test piano"));
  expect(sheet.getByText("Test preset").closest("button")).toHaveAttribute("aria-current", "true");
  fireEvent.click(sheet.getByText("My sound"));
  await waitFor(() => expect(callsTo("loadPreset")[0].args).toEqual({ name: "My sound", bank: "My Presets", preset_type: "full" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

test('the name of the preset opens the presets of the same instrument, and the search covers all', async () => {
  mockPianoteq("9.2.2", v9);
  render(<App />);
  fireEvent.click(await screen.findByTitle("Choose a preset of this instrument"));
  expect(screen.getByRole("dialog", { name: "Test piano" })).toBeInTheDocument();
  fireEvent.click(screen.getByTitle("Back to the instruments"));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "sound my" } });
  expect(within(screen.getByRole("dialog")).getByText("My sound")).toBeInTheDocument();
});

test('the Back button closes one level at a time', async () => {
  mockPianoteq("9.2.2", v9);
  render(<App />);
  const goBack = () => new Promise((resolve) => { window.addEventListener("popstate", resolve, { once: true }); window.history.back(); });

  fireEvent.click(await screen.findByRole("button", { name: "Effects" }));
  fireEvent.click(screen.getByTitle("Presets"));
  fireEvent.click(within(screen.getByRole("dialog")).getByText("Test piano"));
  //The previous test may have left a sheet open, which the browser is still removing from its history
  await waitFor(() => expect(window.history.state).toEqual({ layer: 4 }));

  await goBack();
  expect(screen.getByRole("dialog", { name: "Instruments" })).toBeInTheDocument();
  await goBack();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByTitle("Close Effects")).toBeInTheDocument();
  await goBack();
  expect(screen.queryByTitle("Close Effects")).toBeNull();
  expect(screen.queryByText("Press Back again to leave")).toBeNull();
  await goBack();
  expect(screen.getByText("Press Back again to leave")).toBeInTheDocument();
  expect(window.history.state).toBeNull();
});

test('closing from the page leaves nothing behind for the Back button', async () => {
  mockPianoteq("9.2.2", v9);
  render(<App />);
  fireEvent.click(await screen.findByTitle("Presets"));
  fireEvent.click(within(screen.getByRole("dialog")).getByText("Test piano"));
  fireEvent.click(screen.getByTitle("Close"));
  //Opened again before the browser is done going back
  fireEvent.click(screen.getByTitle("Save preset"));
  await waitFor(() => expect(window.history.state).toEqual({ layer: 2 }));
  expect(screen.getByRole("dialog", { name: "Save preset" })).toBeInTheDocument();
  fireEvent.click(screen.getByTitle("Close"));
  await waitFor(() => expect(window.history.state).toEqual({ layer: 1 }));
});

test('the Back button folds tuning, voicing and design', async () => {
  window.localStorage.clear();
  mockPianoteq("9.2.2", v9);
  render(<App />);
  fireEvent.click(await screen.findByLabelText("Show tuning, voicing and design"));
  await waitFor(() => expect(window.history.state).toEqual({ layer: 2 }));
  window.history.back();
  expect(await screen.findByLabelText("Show tuning, voicing and design")).toBeInTheDocument();
});
