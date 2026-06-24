'use client';

import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon in react-leaflet
if (typeof window !== 'undefined') {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  });
}

function LocationMarker({ lat, lng, onChange }: { lat: number, lng: number, onChange: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onChange(e.latlng.lat, e.latlng.lng);
    },
  });

  return lat && lng ? (
    <Marker position={[lat, lng]} />
  ) : null;
}

function MapUpdater({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], map.getZoom());
  }, [center.lat, center.lng, map]);
  return null;
}

export default function MapPicker({ 
  lat, 
  lng, 
  onChange 
}: { 
  lat?: number, 
  lng?: number, 
  onChange: (lat: number, lng: number) => void 
}) {
  const [mounted, setMounted] = useState(false);
  const mapRef = useRef<L.Map | null>(null);
  const defaultCenter = { lat: 28.6139, lng: 77.2090 }; // Default to New Delhi if undefined
  const center = lat && lng ? { lat, lng } : defaultCenter;

  useEffect(() => {
     
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-[300px] w-full bg-slate-50 rounded-md border border-slate-200 animate-pulse" />;

  return (
    <div className="h-[300px] w-full rounded-md overflow-hidden border border-slate-200">
      <MapContainer ref={mapRef} center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationMarker lat={lat!} lng={lng!} onChange={onChange} />
        <MapUpdater center={center} />
      </MapContainer>
    </div>
  );
}
