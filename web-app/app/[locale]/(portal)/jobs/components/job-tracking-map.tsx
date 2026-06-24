'use client';

import React from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Circle, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet's default icon path issues in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const outletIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

const idleIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [20, 33], iconAnchor: [10, 33], popupAnchor: [1, -28], shadowSize: [33, 33],
});

interface JobTrackingMapProps {
  route: { lat: number; lng: number }[];
  outlet: { lat: number; long: number; geoFenceRadius: number; name: string } | null;
  idleStops: { lat: number; lng: number; durationMins: number }[];
}

export default function JobTrackingMap({ route, outlet, idleStops }: JobTrackingMapProps) {
  const hasRoute = route.length > 0;
  const center: [number, number] = outlet
    ? [outlet.lat, outlet.long]
    : hasRoute
      ? [route[Math.floor(route.length / 2)].lat, route[Math.floor(route.length / 2)].lng]
      : [20.5937, 78.9629];

  return (
    <MapContainer
      center={center}
      zoom={hasRoute ? 14 : 5}
      style={{ height: '100%', width: '100%' }}
      scrollWheelZoom={false}
    >
      <TileLayer
        attribution='&copy; OpenStreetMap'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* Technician Route */}
      {hasRoute && (
        <Polyline
          positions={route.map(p => [p.lat, p.lng])}
          pathOptions={{ color: '#3b82f6', weight: 4, opacity: 0.8 }}
        />
      )}

      {/* Outlet marker + geofence */}
      {outlet && (
        <>
          <Marker position={[outlet.lat, outlet.long]} icon={outletIcon}>
            <Popup><span className="font-semibold">{outlet.name}</span></Popup>
          </Marker>
          <Circle
            center={[outlet.lat, outlet.long]}
            radius={outlet.geoFenceRadius || 100}
            pathOptions={{ color: '#6366f1', fillColor: '#6366f1', fillOpacity: 0.08, weight: 2, dashArray: '6, 6' }}
          />
        </>
      )}

      {/* Idle stops */}
      {idleStops.map((stop, i) => (
        <Marker key={`idle-${i}`} position={[stop.lat, stop.lng]} icon={idleIcon}>
          <Popup>
            <div className="font-semibold text-amber-700">Idle Stop</div>
            <div className="text-sm">{stop.durationMins} minutes stationary</div>
          </Popup>
        </Marker>
      ))}

      {/* Route start marker */}
      {hasRoute && (
        <Marker position={[route[0].lat, route[0].lng]}>
          <Popup>Route Start</Popup>
        </Marker>
      )}
    </MapContainer>
  );
}
