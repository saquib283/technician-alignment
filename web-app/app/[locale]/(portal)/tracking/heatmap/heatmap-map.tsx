'use client';

import { MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import dynamic from 'next/dynamic';

const HeatmapLayer = dynamic(() => import('./heatmap-layer'), { ssr: false });

export default function HeatmapMap({ pings, isPending }: { pings: [number, number, number][], isPending: boolean }) {
  return (
    <MapContainer
      center={[20.5937, 78.9629]}
      zoom={5}
      style={{ height: '100%', width: '100%' }}
    >
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
      />
      {!isPending && pings.length > 0 && <HeatmapLayer points={pings} />}
    </MapContainer>
  );
}
