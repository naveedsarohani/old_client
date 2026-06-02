import { useState, useCallback } from 'react';
import Map, { Marker } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css'; // Yeh lazmi hai
import { X, MapPin } from 'lucide-react';
import { MAPBOX_TOKEN } from '../../configs/environments.js';

function MapPickerModal({ onClose, onConfirm }) {
  const [viewState, setViewState] = useState({
    longitude: 67.0011,
    latitude: 24.8607,
    zoom: 12
  });
  
  // Marker state ko coordinates object rakhein
  const [marker, setMarker] = useState(null);
  const [address, setAddress] = useState('');

  const reverseGeocode = async (lng, lat) => {
    try {
      const res = await fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${MAPBOX_TOKEN}&limit=1`);
      const data = await res.json();
      if (data.features?.length > 0) {
        setAddress(data.features[0].place_name);
      }
    } catch (err) {
    }
  };

  const handleMapClick = useCallback((event) => {
    const { lng, lat } = event.lngLat;
    // Marker update karein
    setMarker({ longitude: lng, latitude: lat });
    // Address fetch karein
    reverseGeocode(lng, lat);
  }, []);

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-xl font-bold text-[#0A0B77]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
            Select Location
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-black transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-6">
          <div className="rounded-xl overflow-hidden h-[400px] border border-gray-100 shadow-inner relative">
            <Map
              {...viewState}
              onMove={evt => setViewState(evt.viewState)}
              onClick={handleMapClick}
              mapStyle="mapbox://styles/mapbox/streets-v12"
              mapboxAccessToken={MAPBOX_TOKEN}
              cursor="pointer" // Mouse pointer change hoga click karne par
            >
              {marker && (
                <Marker 
                  longitude={marker.longitude} 
                  latitude={marker.latitude} 
                  anchor="bottom"
                >
                  {/* Marker UI ko wrapper mein rakhein taake pointer tip base par rahe */}
                  <div className="flex flex-col items-center">
                    <MapPin className="text-primary fill-primary/20 animate-bounce" size={32} />
                    <div className="w-2 h-2 bg-[#0A0B77] rounded-full shadow-lg"></div>
                  </div>
                </Marker>
              )}
            </Map>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-start gap-2 max-w-[70%]">
               <MapPin className="text-gray-400 mt-1 flex-shrink-0" size={18} />
               <p className="text-sm text-[#0A0B77] font-medium leading-tight">
                 {address || 'Click on the map to pin a location'}
               </p>
            </div>
            
            <div className="flex gap-3 w-full sm:w-auto">
              <button 
                onClick={onClose} 
                className="flex-1 sm:flex-none px-6 py-2.5 border border-gray-300 rounded-full text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => { onConfirm(address); onClose(); }} 
                disabled={!address}
                className="flex-1 sm:flex-none px-8 py-2.5 bg-primary text-white rounded-full text-sm font-bold shadow-md hover:bg-[#4F4F8A] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MapPickerModal;
