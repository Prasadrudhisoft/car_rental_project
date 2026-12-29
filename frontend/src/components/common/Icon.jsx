import React from 'react';
import './Icon.css';

/**
 * Line/solid icon from Font Awesome 6 (loaded in public/index.html).
 * Inherits the surrounding font size and colour.
 *   name    – icon name without the "fa-" prefix, e.g. "location-dot"
 *   gap     – adds space before the text that follows
 *   regular – use the outline style
 */
export default function Icon({ name, gap = false, regular = false, color }) {
    return (
        <i
            className={`app-icon fa-${regular ? 'regular' : 'solid'} fa-${name}${gap ? ' app-icon--gap' : ''}`}
            style={color ? { color } : undefined}
            aria-hidden="true"
        />
    );
}
