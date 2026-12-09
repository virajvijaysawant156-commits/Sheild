import { GeoLocation, Incident, IncidentStatus } from '../types/shield';

export const DEFAULT_CENTER: { lat: number; lng: number; label: string } = {
  lat: 12.9716,
  lng: 77.5946,
  label: 'Central Metro District (Simulated Demo Zone)',
};

export const STATUS_PROGRESSION: IncidentStatus[] = [
  'SOS Alert Generated',
  'Alert Received',
  'Responder Acknowledged',
  'Team Assigned',
  'Assistance in Progress',
  'Assistance Completed',
];

export function getStatusStepIndex(status: IncidentStatus): number {
  const idx = STATUS_PROGRESSION.indexOf(status);
  return idx === -1 ? 0 : idx;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function formatCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function formatTimeAgo(isoString: string): string {
  const now = Date.now();
  const then = new Date(isoString).getTime();
  const diffSec = Math.max(0, Math.floor((now - then) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export interface GeolocationResult {
  ok: boolean;
  location?: GeoLocation;
  errorReason?: 'permission_denied' | 'unavailable' | 'timeout' | 'unsupported';
  errorMessage?: string;
}

export function requestBrowserGPS(): Promise<GeolocationResult> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({
        ok: false,
        errorReason: 'unsupported',
        errorMessage: 'Browser geolocation is not supported on this device.',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          ok: true,
          location: {
            lat: Number(position.coords.latitude.toFixed(6)),
            lng: Number(position.coords.longitude.toFixed(6)),
            accuracyMeters: Math.round(position.coords.accuracy),
            source: 'GPS',
            addressLabel: 'Device GPS Coordinates',
            updatedAt: new Date().toISOString(),
          },
        });
      },
      (err) => {
        let errorReason: GeolocationResult['errorReason'] = 'unavailable';
        let errorMessage = 'Unable to retrieve device GPS coordinates.';
        if (err.code === err.PERMISSION_DENIED) {
          errorReason = 'permission_denied';
          errorMessage = 'Location permission was denied. Select a location manually on the map or use a clearly labeled simulated demo location.';
        } else if (err.code === err.TIMEOUT) {
          errorReason = 'timeout';
          errorMessage = 'GPS request timed out. You can retry GPS, pick a point on the map, or use a simulated demo location.';
        }
        resolve({
          ok: false,
          errorReason,
          errorMessage,
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 0,
      }
    );
  });
}

export function exportIncidentsToCSV(incidents: Incident[]): void {
  const headers = [
    'Incident ID',
    'SOS',
    'Category',
    'Priority',
    'Status',
    'Title',
    'Required Resource',
    'Assigned Team ID',
    'Shortage Warning',
    'Latitude',
    'Longitude',
    'Accuracy (m)',
    'Location Source',
    'Location Label',
    'Anonymous',
    'Created At',
    'Updated At',
  ];

  const escapeCell = (val: string | number | boolean | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = incidents.map((inc) => [
    inc.id,
    inc.isSOS ? 'Yes' : 'No',
    inc.category,
    inc.priority,
    inc.status,
    inc.title,
    inc.requiredResourceType,
    inc.assignedTeamId ?? 'Unassigned',
    inc.shortageWarning ? 'Yes' : 'No',
    inc.location.lat,
    inc.location.lng,
    inc.location.accuracyMeters ?? 'N/A',
    inc.location.source,
    inc.location.addressLabel,
    inc.anonymous ? 'Yes' : 'No',
    inc.createdAt,
    inc.updatedAt,
  ]);

  const csvContent =
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `shield-women-safety-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
