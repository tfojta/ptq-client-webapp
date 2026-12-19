export function getSwitchToBooleanValue(switchValue) {
    const v = switchValue && switchValue === "On" ? true : false;
    return v;
}

/**
 * Pianoteq 9 renamed every parameter id, ex: "Effect[1].Param[2]" became "effect_1_param_2".
 * Converting both styles to the v9 one allows the same lookup to work with all versions.
 */
export function normalizeParameterId(id = "") {
    return id.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

export class InstrumentParameters {
    constructor(params = []) {
        this.parameters = params;
        this.paramsByIds = new Map(this.parameters.map((e) => { return [normalizeParameterId(e.id), e] }));
    }

    /**
     * @param {String} id of the parameter, in either the v8 or v9 style
     * @returns the parameter as provided by Pianoteq, or undefined when this version does not have it
     */
    byId(id) {
        return this.paramsByIds.get(normalizeParameterId(id));
    }

    /**
     * The meaning of an effect's numbered parameters depends on the Pianoteq version and on the effect loaded in the slot.
     * Ex: Param[4] of an equalizer is the frequency of band 2 in v8, but the filter type of band 1 in v9.
     * The name, ex: "Eff 2 PEQ2F", always tells what the parameter really is.
     * @param {Number} slot of the effect, 1 to 3
     * @param {String} name of the parameter without its "Eff n" prefix
     * @returns the parameter, or undefined when the slot does not have it
     */
    effectParam(slot, name) {
        return this.parameters.find((e) => e.name === `Eff ${slot} ${name}`);
    }

    //Output parameters
    get dynamics() {
        return this.byId("Dynamics");
    }

    get volume() {
        return this.byId("Volume");
    }

    get outputMode() {
        return this.byId("Output Mode");
    }

    get condition() {
        return this.byId("Condition");
    }

    get lid() {
        return this.byId("Lid")
    }

    get isLidOff() {
        return this.lid.text === "Off";
    }

    get lidPosition() {
        return this.byId("Lid Position")
    }

    // Voicing parameters
    get hammerHardnessPiano() {
        return this.byId("Hammer Hardness Piano");
    }

    get hammerHardnessMezzo() {
        return this.byId("Hammer Hardness Mezzo");
    }

    get hammerHardnessForte() {
        return this.byId("Hammer Hardness Forte");
    }

    get hammerNoise() {
        return this.byId("Hammer Noise");
    }

    get strikePoint() {
        return this.byId("Strike Point");
    }

    get softPedalSmoothing() {
        return this.byId("Soft Level");
    }

    // Effects parameters
    get postFxGain() {
        return this.byId("Post Effect Gain");
    }

    //Delay section
    get delaySwitch() {
        return this.byId("Effect[1].Switch");
    }
    get delayMix() {
        return this.effectParam(1, "DelMix");
    }
    get delayTime() {
        return this.effectParam(1, "DelTime");
    }
    get delayFeedback() {
        return this.effectParam(1, "DelFb");
    }
    get delayTone() {
        return this.effectParam(1, "DelTone");
    }
    get delayPolarity() {
        return this.effectParam(1, "DelPol");
    }

    // Equalizer #1
    get eq1() {
        return this.byId("Effect[2].Switch");
    }
    get eq1Frequency1() {
        return this.effectParam(2, "PEQ1F");
    }
    get eq1Gain1() {
        return this.effectParam(2, "PEQ1G");
    }
    get eq1QFactor1() {
        return this.effectParam(2, "PEQ1Q");
    }
    get eq1Type1() {
        return this.effectParam(2, "PEQ1T");
    }
    get eq1Frequency2() {
        return this.effectParam(2, "PEQ2F");
    }
    get eq1Gain2() {
        return this.effectParam(2, "PEQ2G");
    }
    get eq1QFactor2() {
        return this.effectParam(2, "PEQ2Q");
    }
    get eq1Type2() {
        return this.effectParam(2, "PEQ2T");
    }
    get eq1Frequency3() {
        return this.effectParam(2, "PEQ3F");
    }
    get eq1Gain3() {
        return this.effectParam(2, "PEQ3G");
    }

    // Equalizer #2
    get eq2() {
        return this.byId("Effect[3].Switch");
    }
    get eq2Frequency1() {
        return this.effectParam(3, "PEQ1F");
    }
    get eq2Gain1() {
        return this.effectParam(3, "PEQ1G");
    }
    get eq2QFactor1() {
        return this.effectParam(3, "PEQ1Q");
    }
    get eq2Type1() {
        return this.effectParam(3, "PEQ1T");
    }
    get eq2Frequency2() {
        return this.effectParam(3, "PEQ2F");
    }
    get eq2Gain2() {
        return this.effectParam(3, "PEQ2G");
    }
    get eq2QFactor2() {
        return this.effectParam(3, "PEQ2Q");
    }
    get eq2Type2() {
        return this.effectParam(3, "PEQ2T");
    }
    get eq2Frequency3() {
        return this.effectParam(3, "PEQ3F");
    }
    get eq2Gain3() {
        return this.effectParam(3, "PEQ3G");
    }

    //Reverb section
    get reverbSwitch() {
        return this.byId("Reverb Switch");
    }
    get reverbMix() {
        return this.byId("Reverb Mix");
    }
    get reverbDuration() {
        return this.byId("Reverb Duration");
    }
    get reverbRoomDimensions() {
        return this.byId("Room Dimensions");
    }
    get reverbPreDelay() {
        return this.byId("Reverb Pre-delay");
    }
    get reverbEarlyReflections() {
        return this.byId("Reverb Early Reflections");
    }
    get reverbTone() {
        return this.byId("Reverb Tone");
    }

    // Note effects
    get nfxAttackEnvelope() {
        return this.byId("Attack Envelope");
    }

    // Note effects - Modulation
    get nfxModulationRate() {
        return this.byId("NFX Lfo Rate");
    }
    get nfxModulationOnsetDuration() {
        return this.byId("NFX Onset Duration");
    }
    get nfxModulationShape() {
        return this.byId("NFX Lfo Shape");
    }
    get nfxModulationShapeSkew() {
        return this.byId("NFX Lfo Skew");
    }
    get nfxModulationPhase() {
        return this.byId("NFX Lfo Phase");
    }
    get nfxModulationPhaseLocked() {
        return this.byId("NFX Lfo Phase Locked");
    }

    //Note effects - Vibrato
    get nfxVibratoDepth() {
        return this.byId("NFX Vibrato");
    }
    get nfxVibratoOffset() {
        return this.byId("NFX Vibrato Offset");
    }

    //Note effects - Tremolo
    get nfxTremoloDepth() {
        return this.byId("NFX Tremolo Depth");
    }
    get nfxTremoloPhase() {
        return this.byId("NFX Tremolo Phase");
    }

    // Design parameters
    get sbImpedance() {
        return this.byId("Impedance");
    }

    get sbCutoff() {
        return this.byId("Impedance Cutoff") || this.byId("Cutoff Freq");
    }

    get sbQFactor() {
        return this.byId("Q Factor");
    }

    get stringLength() {
        return this.byId("String Length");
    }

    get sympatheticResonance() {
        return this.byId("Sympathetic Resonance");
    }

    get duplexScale() {
        return this.byId("Duplex Scale Resonance");
    }

    get bloomingEnergy() {
        return this.byId("Blooming Energy");
    }

    get bloomingInertia() {
        return this.byId("Blooming Inertia");
    }

    //Spectrum profile
    get spectrumProfile1() {
        return this.byId("Profil[1]");
    }

    get spectrumProfile2() {
        return this.byId("Profil[2]");
    }

    get spectrumProfile3() {
        return this.byId("Profil[3]");
    }

    get spectrumProfile4() {
        return this.byId("Profil[4]");
    }

    get spectrumProfile5() {
        return this.byId("Profil[5]");
    }

    get spectrumProfile6() {
        return this.byId("Profil[6]");
    }

    get spectrumProfile7() {
        return this.byId("Profil[7]");
    }

    get spectrumProfile8() {
        return this.byId("Profil[8]");
    }

    //Piano action
    get damperNoise() {
        return this.byId("Damper Noise");
    }

    get damperPosition() {
        return this.byId("Damper Position");
    }

    get lastDamperNote() {
        return this.byId("Last Damper");
    }

    get sustainPedalNoise() {
        return this.byId("Pedal Noise");
    }

    get keyReleaseNoise() {
        return this.byId("Key Release Noise");
    }

    get damperDuration() {
        return this.byId("Damping Duration");
    }

    get mute() {
        return this.byId("Mute");
    }

    //Mallet bounce
    get bounceSwitch() {
        return this.byId("Bounce Switch");
    }
        
    get bounceSync() {
        return this.byId("Bounce Sync");
    }

    get bounceDelay() {
        return this.byId("Bounce Delay");
    }

    get bounceDelayLoss() {
        return this.byId("Bounce Delay Loss");
    }

    get bounceVelocity() {
        return this.byId("Bounce Velocity Sensitivity");
    }

    get bounceVelocityLoss() {
        return this.byId("Bounce Velocity Loss");
    }

    get bounceHumanization() {
        return this.byId("Bounce Humanization");
    }
}