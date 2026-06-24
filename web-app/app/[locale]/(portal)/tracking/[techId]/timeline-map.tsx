'use client';

import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Coordinate } from '@/lib/route-comparator';
import { Card } from '@/components/ui/card';

// Fix Leaflet's default icon path issues in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const startIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const destIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const waypointIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface TimelineMapProps {
  actualRoute: Coordinate[];
  optimalRoute: Coordinate[];
  waypoints?: Coordinate[];
  idleStops?: { lat: number, lng: number, durationMins: number }[];
}

function MapUpdater({ currentLocation, isPlaying, allRoute }: { currentLocation: Coordinate | null, isPlaying: boolean, allRoute: Coordinate[] }) {
  const map = useMap();
  const wasPlaying = useRef(false);
  
  useEffect(() => {
    if (isPlaying && currentLocation) {
      if (!wasPlaying.current) {
        // Just started playing, zoom in and center immediately
        map.setView([currentLocation.lat, currentLocation.lng], 15, { animate: true });
        wasPlaying.current = true;
      } else {
        // Already playing, only pan if the marker gets near the edges!
        // This allows tiles to load perfectly without constantly interrupting the network.
        map.panInside([currentLocation.lat, currentLocation.lng], { padding: [150, 150], animate: true });
      }
    } else if (!isPlaying && allRoute.length > 0) {
      wasPlaying.current = false;
      // Fit to see the entire route when paused
      const bounds = L.latLngBounds(allRoute.map(p => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [currentLocation, isPlaying, allRoute, map]);

  return null;
}

export default function TimelineMap({ actualRoute, optimalRoute, waypoints = [], idleStops = [] }: TimelineMapProps) {
  const hasData = actualRoute.length > 0;
  const startCoord = hasData ? [actualRoute[0].lat, actualRoute[0].lng] as [number, number] : [20.5937, 78.9629] as [number, number];
  const endCoord = hasData ? [actualRoute[actualRoute.length - 1].lat, actualRoute[actualRoute.length - 1].lng] as [number, number] : null;

  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackIndex, setPlaybackIndex] = useState(actualRoute.length);

  // Animation Loop
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && playbackIndex < actualRoute.length) {
      interval = setInterval(() => {
        setPlaybackIndex(prev => {
          if (prev + 1 >= actualRoute.length) {
            setIsPlaying(false);
            return actualRoute.length;
          }
          return prev + 1;
        });
      }, 100); // 100ms per ping for smooth marker movement
    }
    return () => clearInterval(interval);
  }, [isPlaying, playbackIndex, actualRoute.length]);

  const togglePlayback = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (playbackIndex >= actualRoute.length) {
        // Reset and play
        setPlaybackIndex(1);
      }
      setIsPlaying(true);
    }
  };

  const displayedRoute = actualRoute.slice(0, playbackIndex);

  return (
    <Card className="h-full w-full min-h-[500px] rounded-xl overflow-hidden border border-slate-200 relative">
      {hasData && (
        <div className="absolute top-4 right-4 z-[1000] bg-white p-2 rounded-xl shadow-md border border-slate-100 flex items-center gap-4">
          <button 
            onClick={togglePlayback}
            className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-semibold hover:bg-brand-700 transition"
          >
            {isPlaying ? 'Pause Replay' : playbackIndex >= actualRoute.length ? 'Play Route Replay' : 'Resume Replay'}
          </button>
          <span className="text-xs font-mono font-medium text-slate-500 bg-slate-50 px-2 py-1 rounded">
            {playbackIndex} / {actualRoute.length} pings
          </span>
        </div>
      )}

      <MapContainer
        center={startCoord}
        zoom={hasData ? 14 : 5}
        style={{ height: '100%', width: '100%' }}
      >
        <MapUpdater 
          currentLocation={displayedRoute.length > 0 ? displayedRoute[displayedRoute.length - 1] : null} 
          isPlaying={isPlaying} 
          allRoute={actualRoute}
        />
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Actual Route (Blue) */}
        {displayedRoute.length > 0 && (
          <Polyline 
            positions={displayedRoute.map(p => [p.lat, p.lng])} 
            pathOptions={{ color: '#3b82f6', weight: 5, opacity: 0.8 }} 
          />
        )}

        {/* Optimal Route (Green - dashed) */}
        {optimalRoute.length > 0 && (
          <Polyline 
            positions={optimalRoute.map(p => [p.lat, p.lng])} 
            pathOptions={{ color: '#10b981', weight: 4, dashArray: '10, 10', opacity: 0.9 }} 
          />
        )}

        {/* Job Waypoints */}
        {waypoints.map((wp, i) => (
          <Marker key={`wp-${i}`} position={[wp.lat, wp.lng]} icon={waypointIcon}>
            <Popup>Job Location {i + 1}</Popup>
          </Marker>
        ))}

        {/* Idle Stops */}
        {idleStops.map((stop, i) => (
          <Marker key={`idle-${i}`} position={[stop.lat, stop.lng]} icon={destIcon}>
            <Popup>
              <div className="font-semibold text-rose-600">Idle Stop Detected</div>
              <div className="text-sm">Duration: {stop.durationMins} minutes</div>
            </Popup>
          </Marker>
        ))}

        {/* Start Marker */}
        {hasData && (
          <Marker position={startCoord} icon={startIcon}>
            <Popup>Start Location (Punch In)</Popup>
          </Marker>
        )}

        {/* End Marker / Current Replay Position */}
        {displayedRoute.length > 0 && (
          <Marker 
            position={[displayedRoute[displayedRoute.length - 1].lat, displayedRoute[displayedRoute.length - 1].lng]} 
            icon={destIcon}
          >
            <Popup>Current Location</Popup>
          </Marker>
        )}
      </MapContainer>
    </Card>
  );
}
