import React, { useState } from 'react';
import hatchback from '../../assets/vehicles/hatchback.svg';
import sedan from '../../assets/vehicles/sedan.svg';
import suv from '../../assets/vehicles/suv.svg';
import luxury from '../../assets/vehicles/luxury.svg';
import van from '../../assets/vehicles/van.svg';
import truck from '../../assets/vehicles/truck.svg';
import './VehicleImage.css';

/* One picture per vehicle category. To use your own artwork or photographs,
   replace the files in src/assets/vehicles or change the imports above. */
export const VEHICLE_ART = { hatchback, sedan, suv, luxury, van, truck };

/**
 * Shows the vehicle's own photo when there is one, otherwise the category picture.
 *   segment – hatchback | sedan | suv | luxury | van | truck
 *   photo   – URL of a vendor-uploaded photo (optional)
 */
export default function VehicleImage({ segment, photo, alt, className = '' }) {
    const [failed, setFailed] = useState(null);
    const art = VEHICLE_ART[String(segment || '').toLowerCase()] || sedan;
    const usePhoto = Boolean(photo) && failed !== photo;

    return (
        <img
            className={`vehicle-img ${usePhoto ? 'vehicle-img--photo' : 'vehicle-img--art'} ${className}`}
            src={usePhoto ? photo : art}
            alt={alt || `${segment || 'Vehicle'}`}
            onError={usePhoto ? () => setFailed(photo) : undefined}
        />
    );
}
