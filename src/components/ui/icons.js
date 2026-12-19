import React from 'react';

const paths = {
    prev: <path d="M15 4 6 12l9 8z" fill="currentColor" />,
    next: <path d="m9 4 9 8-9 8z" fill="currentColor" />,
    library: <path d="M4 4h3v16H4zM9 4h3v16H9zM14.2 5l2.9-.8 4 15.2-2.9.8z" fill="currentColor" />,
    save: <path d="M4 4h13l3 3v13H4zM8 4v5h8V4M8 20v-6h8v6" />,
    reset: <path d="M5 12a7 7 0 1 0 2.2-5.1M4 4v5h5" />,
    undo: <path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3" />,
    redo: <path d="m15 5 5 5-5 5M20 10H10a5 5 0 0 0 0 10h3" />,
    random: <><rect x="4" y="4" width="16" height="16" rx="3" /><g fill="currentColor" stroke="none"><circle cx="8.5" cy="8.5" r="1.5" /><circle cx="15.5" cy="8.5" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="8.5" cy="15.5" r="1.5" /><circle cx="15.5" cy="15.5" r="1.5" /></g></>,
    fold: <path d="m12 6 8 12H4z" fill="currentColor" stroke="none" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    rewind: <path d="M12 5v14l-9-7zM21 5v14l-9-7z" fill="currentColor" stroke="none" />,
    stop: <path d="M6 6h12v12H6z" fill="currentColor" stroke="none" />,
    record: <circle cx="12" cy="12" r="6.5" fill="currentColor" stroke="none" />,
    play: <path d="M7 4v16l13-8z" fill="currentColor" stroke="none" />,
    pause: <path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor" stroke="none" />,
    metronome: <path d="M9 4h6l4 16H5zM12 16l6-11M6.5 15h11" />,
    mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M6 11a6 6 0 0 0 12 0M12 17v4" /></>,
};

export const Icon = ({ name }) => (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{paths[name]}</svg>
);
