import React, { useState } from 'react';
import { pictureFor } from '../domain/pictures';

/**
 * The picture of an instrument, or the fallback when it was not imported
 */
export const InstrumentImage = ({ instr, license, className, fallback = null }) => {
    const [missing, setMissing] = useState(null);
    const picture = pictureFor({ instr, license, className });
    if (!picture || picture.name === missing) {
        return fallback;
    }
    return (
        <span className={`frame ${picture.kind}`}>
            <img key={picture.name} alt="" draggable={false} loading="lazy" src={`${process.env.PUBLIC_URL}/instruments/${picture.name}.webp`} onError={() => setMissing(picture.name)} />
        </span>
    );
}
