import { Metadata } from 'next';
import MapWrapper from './components/map-wrapper';
import { getTechnicianLocations } from '@/actions/tracking';

export const metadata: Metadata = {
  title: 'Technician Tracking | Mystery Rooms',
};

export default function TrackingPage() {
  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] md:h-[calc(100vh-4rem)] -m-4 md:-m-8 bg-slate-50 relative overflow-hidden">
      <MapWrapper />
    </div>
  );
}
