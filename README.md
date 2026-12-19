# Pianoteq client [![CodeQL](https://github.com/robert-rc2i/ptq-client-webapp/actions/workflows/codeql-analysis.yml/badge.svg)](https://github.com/robert-rc2i/ptq-client-webapp/actions/workflows/codeql-analysis.yml)

Control Pianoteq from the browser of your phone, tablet or computer, for example when Pianoteq runs on a computer without a screen.

This is a fork of [robert-rc2i/ptq-client-webapp](https://github.com/robert-rc2i/ptq-client-webapp) with support for Pianoteq 9 and a new interface modelled on Pianoteq's own. It was tested with Pianoteq 9 Standard (9.2.2 and 9.3.1). Support for version 8 is kept, but this fork was not tried with a real one. Stage and Pro should work too, though not every Pro parameter is available.

<p>
  <img src="doc/assets/main.png" width="200" alt="Main screen with a drawing of a grand piano, volume, dynamics and condition">
  <img src="doc/assets/voicing.png" width="200" alt="Voicing panel with hammer hardness and the spectrum profile">
  <img src="doc/assets/instruments.png" width="200" alt="List of instruments with a search field">
  <img src="doc/assets/effects.png" width="200" alt="Effects section with delay and EQ">
</p>

On a wide screen, Tuning, Voicing and Design are side by side:

<img src="doc/assets/computer.png" width="700" alt="The interface on a computer, with all three panels and a six octave keyboard">

## Features

* **Presets:** choose an instrument, then one of its presets, or search all of them. Previous, next, save and reset
* **Tuning, Voicing and Design:** tap the picture of the instrument to open them, and fold them away again to avoid changing anything by accident
* **Sections:** Action, Mallet bounce, Equalizer, Note effects, Effects, Velocity, and Mics & Mix
* **Effects:** three effects and the reverb, with Pianoteq's own effect presets
* **Comparing:** undo, redo, randomize, and A/B switching
* **Playing:** MIDI player and recorder, metronome, and an on-screen keyboard with sustain
* The Back button closes what is open, and warns before leaving the app

What is shown depends on the instrument and on your edition of Pianoteq.

## Installation

Install the app on the computer that runs Pianoteq. Other devices on your network then only need a browser.

![Diagram: a mobile device connects to the computer running Pianoteq and this app](doc/local-deployment.png)

### 1. Start Pianoteq with its API enabled

Add `--serve 0.0.0.0:8081` when starting Pianoteq. The paths below are examples, adapt them to your version and installation:

* Mac: `open "/Applications/Pianoteq 9/Pianoteq 9.app" --args --serve 0.0.0.0:8081`
* Windows: `"C:\Program Files\Modartt\Pianoteq 9\Pianoteq 9.exe" --serve 0.0.0.0:8081`
* Raspberry Pi: `"$HOME/Pianoteq 9/arm-64bit/Pianoteq 9" --serve 0.0.0.0:8081`

> **Note** - `0.0.0.0` makes Pianoteq reachable from your whole network, without a password. Only use it on a network you trust.

### 2. Install Node.js

Get it from [nodejs.org](https://nodejs.org), or from [NodeSource](https://github.com/nodesource/distributions) for a Raspberry Pi. This version was built with Node.js 16.

### 3. Download and build the app

    git clone https://github.com/tfojta/ptq-client-webapp.git
    cd ptq-client-webapp
    npm install
    npm run build

### 4. Start the web server

    npx serve -s build

It prints the address to use, such as `http://192.168.2.59:3000`.

### 5. Open it on your device

Open that address in the browser of your phone, tablet or computer. The app looks for Pianoteq on the same computer, port 8081. If yours is elsewhere, enter its address under **Options**, for example `http://192.168.2.59:8081/jsonrpc`.

For quick access, add the page to your home screen: in Safari with the share button, in Chrome with the ⋮ menu.

### Upgrading

    git pull origin main
    npm install
    npm run build

Then refresh the page on your devices.

## Pictures of the instruments

The pictures belong to Modartt and are not part of this project, which shows simple drawings instead. You can copy them from the manual of your own installation, for your own use, before building:

    npm run import-pictures -- "/path/to/Pianoteq 9/Documentation/pianoteq-english.html"

## Public website

The author of the original project hosts [a public version](http://ptq-web-client.s3-website-us-east-1.amazonaws.com). It is not this fork, so it has neither the new interface nor the changes for Pianoteq 9. See the [original README](https://github.com/robert-rc2i/ptq-client-webapp#readme) for how to use it.

# Final note
I am not affiliated with Modartt.  All references to Modartt are governed by their trademark and licenses.

Hope it helps in your Pianoteq setup and happy playing!
