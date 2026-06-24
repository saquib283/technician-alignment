'use client';

import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTranslations } from 'next-intl';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: '/marker-icon-2x.png',
  iconUrl: '/marker-icon.png',
  shadowUrl: '/marker-shadow.png',
});

const createTechIcon = (url?: string) => {
  return new L.DivIcon({
    html: `<div class="w-8 h-8 rounded-full border-2 border-brand-500 overflow-hidden bg-white shadow-md">
            ${url ? `<img src="${url}" class="w-full h-full object-cover" />` : `<div class="w-full h-full bg-slate-200 flex items-center justify-center font-bold text-slate-500">T</div>`}
           </div>`,
    className: 'bg-transparent',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  });
};

const outletIcon = new L.DivIcon({
  html: `<div class="w-8 h-8 rounded-full border-2 border-slate-800 overflow-hidden bg-slate-800 shadow-md flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
         </div>`,
  className: 'bg-transparent',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

export default function EnrouteMap({ jobs, outlet }: { jobs: any[], outlet: any }) {
  const t = useTranslations('Dashboard');
  
  const center: [number, number] = [outlet?.lat || 20.5937, outlet?.long || 78.9629];

  return (
    <div className="h-[250px] w-full rounded-2xl overflow-hidden border border-slate-200 relative z-0">
      <MapContainer center={center} zoom={13} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {outlet?.lat && outlet?.long && (
          <Marker position={[outlet.lat, outlet.long]} icon={outletIcon}>
            <Popup>
              <strong>{outlet.name}</strong><br/>{outlet.address}
            </Popup>
          </Marker>
        )}

        {jobs.map(job => {
          const tech = job.technician;
          if (!tech || !tech.lastLocationLat || !tech.lastLocationLng) return null;
          return (
            <Marker 
              key={job.id} 
              position={[tech.lastLocationLat, tech.lastLocationLng]} 
              icon={createTechIcon(tech.profilePhotoUrl)}
            >
              <Popup>
                <div className="font-semibold text-sm">{tech.name}</div>
                <div className="text-xs text-slate-500">{t('enRoute')}</div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
