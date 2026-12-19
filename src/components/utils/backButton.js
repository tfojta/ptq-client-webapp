import { useLayoutEffect, useRef } from 'react';

/**
 * Makes the Back button of the phone close what is open, instead of leaving the app.
 *
 * Every open layer (a sheet, a level of the library, a section) has its own entry in the browser history. It has to be
 * added when the user opens the layer: browsers skip the entries that are added without any interaction.
 */
const layers = [];
let depth = 0;
//While layers are being closed by the Back button
let isClosing = false;
//While waiting for the browser to remove the entries of layers that were closed from the page
let isRemoving = false;

const depthOf = (state) => (state && state.layer) || 0;

function sync() {
    if (isClosing || isRemoving) {
        return;
    }
    while (depth < layers.length) {
        depth++;
        window.history.pushState({ layer: depth }, "");
    }
    if (depth > layers.length) {
        //Closed from the page: removes its entries, which is confirmed later by a popstate event
        isRemoving = true;
        window.history.go(layers.length - depth);
    }
}

window.addEventListener("popstate", (e) => {
    depth = depthOf(e.state);
    if (isRemoving) {
        //Not the Back button: what was opened meanwhile stays open
        isRemoving = false;
        sync();
        return;
    }
    isClosing = true;
    while (layers.length > depth) {
        const top = layers[layers.length - 1];
        top.close();
        if (layers[layers.length - 1] === top) {
            break;
        }
    }
    isClosing = false;
    sync();
});

//The page may have been reloaded while something was open
depth = depthOf(window.history.state);
sync();

/**
 * @param {function} onBack closes the layer
 * @param {boolean} isOpen whether there is something to close
 */
export function useBackButton(onBack, isOpen = true) {
    const close = useRef(onBack);
    close.current = onBack;
    useLayoutEffect(() => {
        if (!isOpen) {
            return undefined;
        }
        const layer = { close: () => close.current() };
        layers.push(layer);
        sync();
        return () => {
            layers.splice(layers.indexOf(layer), 1);
            sync();
        };
    }, [isOpen]);
}

/**
 * On the main screen, the first press only warns: leaving by accident is annoying while playing.
 * It starts with the first tap, as browsers ignore what is added to the history before that.
 * @param {function} onWarn tells that the next press leaves
 * @returns a function to stop guarding
 */
export function guardLeaving(onWarn) {
    const remove = () => {
        const index = layers.indexOf(guard);
        if (index >= 0) {
            layers.splice(index, 1);
            sync();
        }
    };
    const guard = { close: () => { remove(); onWarn(); } };
    const arm = () => {
        if (!layers.includes(guard)) {
            layers.unshift(guard);
            sync();
        }
    };
    //Before the click opens anything, so that the guard comes first
    document.addEventListener("click", arm, true);
    return () => {
        document.removeEventListener("click", arm, true);
        remove();
    };
}
