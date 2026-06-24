import { JobState } from '@/types';

export function getJobStateBadgeColors(state: JobState | string): string {
  switch (state) {
    case 'Created':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    case 'Assigned':
    case 'EnRoute':
    case 'QRIssued':
    case 'Onboarded':
    case 'OnSite':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'InProgress':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'AwaitingConfirmation':
    case 'AwaitingRating':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'Completed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'OnHold':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'Cancelled':
      return 'bg-red-50 text-red-700 border-red-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getJobStateIconColors(state: JobState | string): string {
  switch (state) {
    case 'Created':
      return 'text-slate-400';
    case 'Assigned':
    case 'EnRoute':
    case 'QRIssued':
    case 'Onboarded':
    case 'OnSite':
      return 'text-blue-500';
    case 'InProgress':
      return 'text-amber-500';
    case 'AwaitingConfirmation':
    case 'AwaitingRating':
      return 'text-purple-500';
    case 'Completed':
      return 'text-emerald-500';
    case 'OnHold':
      return 'text-orange-500';
    case 'Cancelled':
      return 'text-red-500';
    default:
      return 'text-slate-400';
  }
}
