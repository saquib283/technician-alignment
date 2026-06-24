'use client';

import { useMemo, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { Phone, User, Briefcase, MapPin } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

if (typeof window !== 'undefined') {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  });
}

// Custom pulsing icons using divIcon
const createPulsingIcon = (isActive: boolean, imageUrl?: string | null) => {
  const color = isActive ? 'rgb(16, 185, 129)' : 'rgb(148, 163, 184)'; // emerald-500 or slate-400
  const pulseHtml = isActive 
    ? `<div style="position: absolute; width: 100%; height: 100%; border-radius: 50%; background-color: ${color}; opacity: 0.4; animation: pulse-ring 2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;"></div>`
    : '';

  const innerContent = imageUrl 
    ? `<img src="${imageUrl}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; border: 2px solid white;" />`
    : `<div style="width: 100%; height: 100%; border-radius: 50%; background-color: ${color}; border: 2px solid white; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 14px;"></div>`;

  return new L.DivIcon({
    html: `
      <style>
        @keyframes pulse-ring {
          0% { transform: scale(0.8); opacity: 0.5; }
          100% { transform: scale(2.5); opacity: 0; }
        }
      </style>
      <div style="position: relative; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;">
        ${pulseHtml}
        <div style="position: relative; z-index: 10; width: 28px; height: 28px; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">
          ${innerContent}
        </div>
      </div>
    `,
    className: 'custom-pulse-marker',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
};

interface TechnicianLocation {
  id: string;
  name: string;
  phone: string;
  profilePhotoUrl: string | null;
  lat: number;
  long: number;
  isActive: boolean;
  currentJob?: {
    outletName: string;
    jobTypeName: string;
  };
  lastUpdate?: Date;
}

// Helper component to handle map flying
function MapUpdater({ selectedLoc }: { selectedLoc?: TechnicianLocation | null }) {
  const map = useMap();
  useEffect(() => {
    if (selectedLoc) {
      map.flyTo([selectedLoc.lat, selectedLoc.long], 14, { animate: true, duration: 1.5 });
    }
  }, [selectedLoc, map]);
  return null;
}

export default function MapView({ 
  technicians,
  selectedTechId,
  onTechSelect,
  showWeather = false
}: { 
  technicians: any[],
  selectedTechId?: string | null,
  onTechSelect?: (id: string | null) => void,
  showWeather?: boolean
}) {
  const markerRefs = useRef<Record<string, any>>({});

  const locations = useMemo(() => {
    return technicians.map(tech => {
      let lat = null;
      let long = null;
      let isActive = false;
      let currentJob = undefined;
      let lastUpdate = undefined;

      if (tech.lastLocationLat && tech.lastLocationLng) {
        lat = tech.lastLocationLat;
        long = tech.lastLocationLng;
        lastUpdate = tech.updatedAt ? new Date(tech.updatedAt) : undefined;
      } else if (tech.jobEvents && tech.jobEvents.length > 0) {
        lat = tech.jobEvents[0].lat;
        long = tech.jobEvents[0].long;
        lastUpdate = new Date(tech.jobEvents[0].timestamp);
      }
      
      if (tech.assignedJobs && tech.assignedJobs.length > 0) {
        isActive = true;
        currentJob = {
          outletName: tech.assignedJobs[0].outlet.name,
          jobTypeName: tech.assignedJobs[0].jobType.name,
        };
        if (!lat || !long) {
          lat = tech.assignedJobs[0].outlet.lat;
          long = tech.assignedJobs[0].outlet.long;
        }
      }

      if (!lat || !long) {
        lat = tech.homeBaseLat;
        long = tech.homeBaseLong;
      }

      if (lat && long) {
        return {
          id: tech.id,
          name: tech.name,
          phone: tech.phone,
          profilePhotoUrl: tech.profilePhotoUrl,
          lat,
          long,
          isActive,
          currentJob,
          lastUpdate,
        };
      }
      return null;
    }).filter(Boolean) as TechnicianLocation[];
  }, [technicians]);

  const selectedLoc = useMemo(() => locations.find(l => l.id === selectedTechId), [locations, selectedTechId]);

  const center = useMemo<[number, number]>(() => {
    if (selectedLoc) return [selectedLoc.lat, selectedLoc.long];
    if (locations.length > 0) return [locations[0].lat, locations[0].long];
    return [28.6139, 77.2090]; // Default to Delhi
  }, [locations, selectedLoc]);

  // Open popup when selected from sidebar
  useEffect(() => {
    if (selectedTechId && markerRefs.current[selectedTechId]) {
      markerRefs.current[selectedTechId].openPopup();
    }
  }, [selectedTechId]);

  return (
    <div className="h-full w-full relative">
      <style dangerouslySetInnerHTML={{__html: `
        .muted-tiles {
          filter: grayscale(80%) sepia(10%) hue-rotate(180deg) opacity(0.8) contrast(1.1);
        }
      `}} />
      <MapContainer 
        center={center} 
        zoom={11} 
        style={{ height: '100%', width: '100%', position: 'absolute', top: 0, left: 0 }}
        scrollWheelZoom={true}
        zoomControl={false}
      >
        <MapUpdater selectedLoc={selectedLoc} />
        
        <TileLayer
          className="muted-tiles"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />

        {showWeather && (
          <TileLayer
            attribution="Weather data © RainViewer"
            url="https://tilecache.rainviewer.com/v2/radar/1715004000/256/{z}/{x}/{y}/2/1_1.png"
            opacity={0.6}
            zIndex={10}
            maxNativeZoom={13}
          />
        )}
        
        {locations.map((loc) => (
          <Marker 
            key={loc.id} 
            position={[loc.lat, loc.long]} 
            icon={createPulsingIcon(loc.isActive, loc.profilePhotoUrl)}
            ref={(r) => {
              if (r) markerRefs.current[loc.id] = r;
            }}
            eventHandlers={{
              click: () => {
                if (onTechSelect) onTechSelect(loc.id);
              }
            }}
          >
            <Popup className="custom-popup" closeButton={false} offset={[0, -10]}>
              <div className="space-y-3 min-w-[200px] p-1">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                  <div className="h-10 w-10 bg-slate-100 rounded-full overflow-hidden shrink-0 border border-slate-200">
                    {loc.profilePhotoUrl ? (
                      <Image src={loc.profilePhotoUrl} alt={loc.name} width={40} height={40} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-slate-500 font-bold bg-slate-200">
                        {loc.name.substring(0,2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-sm m-0 text-slate-900 truncate">{loc.name}</h4>
                    <span className={`mt-1 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${loc.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-700 border-slate-200"}`}>
                      {loc.isActive ? 'Active' : 'Offline'}
                    </span>
                  </div>
                </div>
                
                <div className="space-y-2.5 text-sm pt-1">
                  <div className="flex items-center gap-2.5 text-slate-600">
                    <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <a href={`tel:${loc.phone}`} className="text-slate-700 hover:text-brand-600 transition-colors font-medium">{loc.phone}</a>
                  </div>
                  
                  {loc.currentJob ? (
                    <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 space-y-1.5">
                      <div className="flex items-start gap-2.5 text-slate-700">
                        <Briefcase className="h-3.5 w-3.5 mt-0.5 shrink-0 text-brand-500" />
                        <span className="leading-tight font-medium text-xs">{loc.currentJob.jobTypeName}</span>
                      </div>
                      <div className="flex items-start gap-2.5 text-slate-600">
                        <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-400" />
                        <span className="leading-tight text-xs">{loc.currentJob.outletName}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-slate-400 italic text-xs bg-slate-50 p-2 rounded-lg text-center border border-slate-100">
                      No active job assigned
                    </div>
                  )}
                  
                  {loc.lastUpdate && (
                    <div className="text-[10px] text-slate-400 text-center font-medium pt-1">
                      Updated {formatDistanceToNow(loc.lastUpdate, { addSuffix: true })}
                    </div>
                  )}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
