# Pianoteq client

Web app to control Pianoteq from a phone, tablet or computer, over its JSON-RPC API. React 17 with Create React App (react-scripts 5), built with Node.js 16, plain CSS.

This is a fork (`tfojta/ptq-client-webapp`) of `robert-rc2i/ptq-client-webapp`. Open pull requests against the fork's `main`: GitHub preselects the original project.

## Rules
- `public/instruments/` holds pictures that belong to Modartt, imported with `npm run import-pictures`. Never commit or publish them, nor a `build/` made with them. Take screenshots for the README without them.
- This repository is public: no addresses, names or other details of a particular installation.
- Support both Pianoteq 9 and 8. Version 8 is only covered by the tests, with saved responses.

## Commands
- `CI=true npm test`: runs the tests once.
- `npm start`: development server.
- `npm run build` writes to `build/`. If that folder is being served, the live app changes at once, so build elsewhere and swap after checking:

      BUILD_PATH=../ptq-build npm run build
      mv build ../ptq-build-old && mv ../ptq-build build

  `serve -s build` does not need a restart. Delete `../ptq-build-old` when the new build works.

## Code
- `src/components/api/pqtApi.js`: all calls to Pianoteq. `ApiConfigs.js` has the address, by default port 8081 of the host serving the page; Options overrides it (`ptqUrl` in localStorage).
- `src/components/domain/`: `parameters.js` looks up parameters and recognizes effects, `pictures.js` matches instruments with pictures.
- `src/components/utils/`: `instrumentContext.js` is the shared state, `backButton.js` handles the Back button.
- `src/components/ui/`: `header.js` (player, metronome, options, preset bar), `library.js` (choosing and saving presets), `soundboard.js` (Tuning, Voicing, Design), `stage.js` (volume and the sections), `keyboard.js`, `controls.js` (sheets, sliders and other shared controls).
- `doc/pianoteq-api/`: saved responses of several Pianoteq versions, also used by the tests.

## Pianoteq API
- Version 9 renamed every parameter id: `Effect[1].Param[2]` became `effect_1_param_2`. `InstrumentParameters.byId` accepts both styles.
- What the numbered effect parameters mean depends on the version and the loaded effect, so they are recognized by name (`Eff 2 PEQ2F`), not by number.
- Version 9 has 2 equalizer bands with a type in the EQ effect, version 8 has 3 bands.
- Sliders write `normalized_value` (0 to 1), which avoids parsing units and ranges.
- `resetPreset` restores the saved preset and discards unsaved changes.
- There is no authentication: anyone who can reach the port can control Pianoteq.

## Interface
- Every layer that can be closed (sheet, level, section) uses `useBackButton`, which gives it an entry in the browser history. `Sheet` already does.
- Browsers ignore history entries added before the first tap, so Back can leave right after a page load. That is expected.
- Sliders only move when dragged sideways, so that scrolling or tapping does not change the sound.
- Check changes at phone width (320 to 390 px) and on a wide screen: nothing may overflow sideways.

## Testing with a real Pianoteq
Someone may be playing. Prefer the tests or a stand-in server. Before writing to a live instance, check that no notes are sounding and that the preset has no unsaved changes, and restore it afterwards.
