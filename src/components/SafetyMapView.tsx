import React, { useState } from 'react';
import { Eye, Layers, Lock } from 'lucide-react';
import { useShield } from '../context/ShieldContext';
import { LeafletMap, MapFilters } from './LeafletMap';

export const SafetyMapView: React.FC = () => {
  const {
    state,
    viewMode,
    focusedMapCoord,
    setFocusedMapCoord,
    openIncidentInResponder,
  } = useShield();

  const [filters, setFilters] = useState<MapFilters>({
    sos: true,
    unsafe: true,
    shelters: true,
    police: true,
    hospitals: true,
    teams: true,
  });

  const toggleFilter = (key: keyof MapFilters) => {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filterButtons: { key: keyof MapFilters; label: string; responderOnly?: boolean }[] = [
    { key: 'sos', label: viewMode === 'citizen' ? 'My Active SOS' : 'Active SOS Alerts' },
    { key: 'unsafe', label: 'Unsafe Zone Reports' },
    { key: 'shelters', label: 'Women Shelters & Hubs' },
    { key: 'police', label: 'Police Stations' },
    { key: 'hospitals', label: 'Hospitals & Medical' },
    { key: 'teams', label: 'Response Teams', responderOnly: true },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#10162B] p-5">
        <div>
          <p className="text-xs font-medium text-violet-300">
            Interactive Leaflet &amp; OpenStreetMap · Simulated District Coordinates
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-50">Women Safety Map</h1>
          <p className="mt-1 text-xs text-slate-400">
            {viewMode === 'citizen'
              ? 'Privacy Protection Active: Other citizens’ active SOS locations are hidden. Safe facilities and public unsafe-zone advisories remain visible.'
              : 'Responder Operational View: Displays all active SOS alerts, reported unsafe locations, response team positions, and safe facilities.'}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-slate-200">
          {viewMode === 'citizen' ? (
            <>
              <Lock className="h-4 w-4 text-emerald-400" />
              <span>Citizen Privacy Mode</span>
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 text-violet-400" />
              <span>Responder Full Dispatch Layer</span>
            </>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#10162B] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <Layers className="h-4 w-4 text-violet-400" />
            Map Layers:
          </span>
          {filterButtons
            .filter((b) => !b.responderOnly || viewMode === 'responder')
            .map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => toggleFilter(btn.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filters[btn.key]
                    ? 'bg-violet-600 text-white'
                    : 'border border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {btn.label}
              </button>
            ))}
        </div>

        {focusedMapCoord && (
          <button
            type="button"
            onClick={() => setFocusedMapCoord(null)}
            className="text-xs font-medium text-sky-300 hover:text-sky-200"
          >
            Clear Focus ({focusedMapCoord.label || 'Pin'})
          </button>
        )}
      </div>

      {/* Map Container */}
      <LeafletMap
        incidents={state.incidents}
        facilities={state.facilities}
        teams={state.teams}
        viewMode={viewMode}
        activeCitizenIncidentId={state.activeCitizenIncidentId}
        citizenLocation={state.citizenLocation}
        filters={filters}
        focusCoord={focusedMapCoord}
        onInspectIncident={(id) => openIncidentInResponder(id)}
        heightClass="h-[520px]"
      />

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-slate-800 bg-[#10162B] px-5 py-3 text-xs text-slate-300">
        <span>
          <strong className="text-red-400">SOS / Critical</strong> Red Marker
        </span>
        <span>
          <strong className="text-amber-400">! / Medium-High</strong> Orange/Amber Marker
        </span>
        <span>
          <strong className="text-violet-400">SH</strong> Women Shelter / Assistance Hub
        </span>
        <span>
          <strong className="text-blue-400">PS</strong> Police Station
        </span>
        <span>
          <strong className="text-emerald-400">H+</strong> Hospital / Emergency Medical
        </span>
        {viewMode === 'responder' && (
          <span>
            <strong className="text-purple-300">Team Code</strong> Response Team Unit
          </span>
        )}
      </div>
    </div>
  );
};
