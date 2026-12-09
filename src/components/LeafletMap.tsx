import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Incident, ResponseTeam, SafeFacility, ViewMode } from '../types/shield';
import { DEFAULT_CENTER } from '../utils/geo';

export interface MapFilters {
  sos: boolean;
  unsafe: boolean;
  shelters: boolean;
  police: boolean;
  hospitals: boolean;
  teams: boolean;
}

interface LeafletMapProps {
  incidents?: Incident[];
  facilities?: SafeFacility[];
  teams?: ResponseTeam[];
  viewMode: ViewMode;
  activeCitizenIncidentId?: string | null;
  citizenLocation?: { lat: number; lng: number; source: string; addressLabel: string } | null;
  filters?: MapFilters;
  heightClass?: string;
  selectionMode?: boolean;
  selectedPoint?: { lat: number; lng: number } | null;
  onSelectPoint?: (lat: number, lng: number) => void;
  focusCoord?: { lat: number; lng: number; label?: string } | null;
  onInspectIncident?: (incidentId: string) => void;
}

function createPinIcon(color: string, label: string, ringColor?: string): L.DivIcon {
  const ring = ringColor ? `box-shadow: 0 0 0 4px ${ringColor};` : '';
  return L.divIcon({
    className: 'shield-custom-marker',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;background:${color};border:2px solid #0F172A;color:#FFFFFF;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;${ring}">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  incidents = [],
  facilities = [],
  teams = [],
  viewMode,
  activeCitizenIncidentId,
  citizenLocation,
  filters = {
    sos: true,
    unsafe: true,
    shelters: true,
    police: true,
    hospitals: true,
    teams: true,
  },
  heightClass = 'h-[420px]',
  selectionMode = false,
  selectedPoint = null,
  onSelectPoint,
  focusCoord = null,
  onInspectIncident,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat = focusCoord?.lat ?? selectedPoint?.lat ?? DEFAULT_CENTER.lat;
    const initialLng = focusCoord?.lng ?? selectedPoint?.lng ?? DEFAULT_CENTER.lng;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: 14,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      if (selectionMode && onSelectPoint) {
        onSelectPoint(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [selectionMode, onSelectPoint]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCoord) return;
    map.setView([focusCoord.lat, focusCoord.lng], 15, { animate: true });
  }, [focusCoord]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPoint || !selectionMode) return;
    map.setView([selectedPoint.lat, selectedPoint.lng], Math.max(map.getZoom(), 14), {
      animate: true,
    });
  }, [selectedPoint, selectionMode]);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // 1. Facilities
    facilities.forEach((fac) => {
      const isShelter =
        fac.category === 'Women Safety Shelter' ||
        fac.category === 'Women Assistance Centre' ||
        fac.category === 'Community Support Centre';
      const isPolice = fac.category === 'Police Station';
      const isHospital =
        fac.category === 'Hospital' || fac.category === 'Emergency Medical Centre';

      if (isShelter && !filters.shelters) return;
      if (isPolice && !filters.police) return;
      if (isHospital && !filters.hospitals) return;

      const color = isPolice ? '#2563EB' : isHospital ? '#059669' : '#7C3AED';
      const code = isPolice ? 'PS' : isHospital ? 'H+' : 'SH';
      const marker = L.marker([fac.lat, fac.lng], {
        icon: createPinIcon(color, code),
      });

      marker.bindPopup(`
        <div style="min-width:210px;font-size:12px;line-height:1.45;">
          <div style="font-weight:700;font-size:13px;margin-bottom:4px;color:#F8FAFC;">${escapeHtml(fac.name)}</div>
          <div style="color:#94A3B8;margin-bottom:6px;">${escapeHtml(fac.category)} · ${escapeHtml(fac.availability)}</div>
          <div style="color:#CBD5E1;margin-bottom:4px;">${escapeHtml(fac.address)}</div>
          <div style="color:#A78BFA;font-family:'JetBrains Mono',monospace;">${escapeHtml(fac.phone)}</div>
          ${fac.capacityInfo ? `<div style="margin-top:4px;color:#34D399;">${escapeHtml(fac.capacityInfo)}</div>` : ''}
        </div>
      `);
      marker.addTo(group);
    });

    // 2. Incidents (Strict Privacy Rule: In Citizen View, NEVER expose other women's precise SOS locations!)
    incidents.forEach((inc) => {
      if (inc.status === 'Assistance Completed') return;

      const isOwnSOS = inc.id === activeCitizenIncidentId || inc.isUserSessionSOS;
      if (viewMode === 'citizen' && inc.isSOS && !isOwnSOS) {
        // Hide other citizens' exact emergency locations in Citizen View
        return;
      }

      const isUnsafeReport =
        !inc.isSOS &&
        (inc.category === 'Unsafe Public Location' ||
          inc.category === 'Suspicious Activity' ||
          inc.category === 'Harassment');

      if (inc.isSOS && !filters.sos) return;
      if (!inc.isSOS && !filters.unsafe) return;

      const color =
        inc.priority === 'Critical'
          ? '#DC2626'
          : inc.priority === 'High'
            ? '#EA580C'
            : inc.priority === 'Medium'
              ? '#D97706'
              : '#64748B';

      const ring =
        inc.priority === 'Critical' ? 'rgba(239, 68, 68, 0.35)' : undefined;
      const code = inc.isSOS ? 'SOS' : isUnsafeReport ? '!' : 'INC';

      // For public unsafe advisories in Citizen View, slightly generalize label and omit private reporter details
      const popupTitle =
        viewMode === 'citizen' && !isOwnSOS
          ? `Safety Advisory · ${inc.category}`
          : `${inc.id} · ${inc.title}`;

      const marker = L.marker([inc.location.lat, inc.location.lng], {
        icon: createPinIcon(color, code, ring),
      });

      const popupContainer = document.createElement('div');
      popupContainer.style.minWidth = '220px';
      popupContainer.style.fontSize = '12px';
      popupContainer.style.lineHeight = '1.45';
      popupContainer.innerHTML = `
        <div style="font-weight:700;font-size:13px;margin-bottom:4px;color:#F8FAFC;">${escapeHtml(popupTitle)}</div>
        <div style="color:#FCA5A5;margin-bottom:4px;">${escapeHtml(inc.priority)} Priority · ${escapeHtml(inc.status)}</div>
        <div style="color:#CBD5E1;margin-bottom:4px;">${escapeHtml(inc.location.addressLabel)}</div>
        <div style="color:#94A3B8;font-family:'JetBrains Mono',monospace;">Source: ${escapeHtml(inc.location.source)} · ${inc.location.lat.toFixed(4)}, ${inc.location.lng.toFixed(4)}</div>
      `;

      if (viewMode === 'responder' && onInspectIncident) {
        const btn = document.createElement('button');
        btn.textContent = 'Open in Responder Queue';
        btn.style.marginTop = '8px';
        btn.style.padding = '5px 10px';
        btn.style.borderRadius = '6px';
        btn.style.background = '#7C3AED';
        btn.style.color = '#FFFFFF';
        btn.style.fontWeight = '600';
        btn.style.cursor = 'pointer';
        btn.style.border = 'none';
        btn.onclick = () => onInspectIncident(inc.id);
        popupContainer.appendChild(btn);
      }

      marker.bindPopup(popupContainer);
      marker.addTo(group);
    });

    // 3. Response Teams (Responder View only)
    if (viewMode === 'responder' && filters.teams) {
      teams.forEach((team) => {
        const color =
          team.status === 'Available'
            ? '#10B981'
            : team.status === 'Deployed'
              ? '#8B5CF6'
              : '#64748B';
        const marker = L.marker([team.location.lat, team.location.lng], {
          icon: createPinIcon(color, team.callSign.slice(0, 3)),
        });
        marker.bindPopup(`
          <div style="min-width:200px;font-size:12px;line-height:1.45;">
            <div style="font-weight:700;font-size:13px;color:#F8FAFC;">${escapeHtml(team.name)}</div>
            <div style="color:#A78BFA;margin:3px 0;">${escapeHtml(team.callSign)} · ${escapeHtml(team.type)}</div>
            <div style="color:#CBD5E1;">Status: ${escapeHtml(team.status)}${team.assignedIncidentId ? ` (${escapeHtml(team.assignedIncidentId)})` : ''}</div>
            <div style="color:#94A3B8;margin-top:3px;">${escapeHtml(team.location.areaLabel)}</div>
          </div>
        `);
        marker.addTo(group);
      });
    }

    // 4. Citizen live / selected point
    if (citizenLocation && !selectionMode) {
      const marker = L.marker([citizenLocation.lat, citizenLocation.lng], {
        icon: createPinIcon('#0EA5E9', 'YOU', 'rgba(14, 165, 233, 0.35)'),
      });
      marker.bindPopup(`
        <div style="font-size:12px;">
          <div style="font-weight:700;color:#F8FAFC;">Your Shared Location</div>
          <div style="color:#7DD3FC;">Source: ${escapeHtml(citizenLocation.source)}</div>
          <div style="color:#CBD5E1;">${citizenLocation.lat.toFixed(5)}, ${citizenLocation.lng.toFixed(5)}</div>
        </div>
      `);
      marker.addTo(group);
    }

    if (selectionMode && selectedPoint) {
      const marker = L.marker([selectedPoint.lat, selectedPoint.lng], {
        icon: createPinIcon('#EC4899', 'PIN', 'rgba(236, 72, 153, 0.35)'),
      });
      marker.bindPopup(`
        <div style="font-size:12px;">
          <div style="font-weight:700;color:#F8FAFC;">Selected Location</div>
          <div style="color:#CBD5E1;font-family:'JetBrains Mono',monospace;">${selectedPoint.lat.toFixed(5)}, ${selectedPoint.lng.toFixed(5)}</div>
        </div>
      `);
      marker.addTo(group);
    }
  }, [
    incidents,
    facilities,
    teams,
    viewMode,
    activeCitizenIncidentId,
    citizenLocation,
    filters,
    selectionMode,
    selectedPoint,
    onInspectIncident,
  ]);

  return (
    <div className={`relative w-full overflow-hidden rounded-xl border border-slate-800 ${heightClass}`}>
      <div
        ref={containerRef}
        className={`h-full w-full ${selectionMode ? 'cursor-crosshair' : ''}`}
        aria-label="S.H.I.E.L.D. Interactive Women Safety Map"
      />
      {selectionMode && (
        <div className="pointer-events-none absolute top-3 left-3 z-[400] rounded-lg border border-violet-500/40 bg-slate-950/90 px-3 py-1.5 text-xs font-medium text-violet-200 backdrop-blur-sm">
          Click anywhere on the map to manually pin your location
        </div>
      )}
    </div>
  );
};
