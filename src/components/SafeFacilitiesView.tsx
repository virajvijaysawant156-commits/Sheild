import React, { useMemo, useState } from 'react';
import { Building2, MapPin, Phone, Search, ShieldCheck } from 'lucide-react';
import { useShield } from '../context/ShieldContext';
import { FacilityCategory } from '../types/shield';
import { calculateDistanceKm, DEFAULT_CENTER } from '../utils/geo';

const CATEGORY_TABS: ('ALL' | FacilityCategory)[] = [
  'ALL',
  'Women Safety Shelter',
  'Police Station',
  'Hospital',
  'Emergency Medical Centre',
  'Women Assistance Centre',
  'Community Support Centre',
];

export const SafeFacilitiesView: React.FC = () => {
  const { state, setFocusedMapCoord, setActiveTab } = useShield();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | FacilityCategory>('ALL');

  const refLat = state.citizenLocation?.lat ?? DEFAULT_CENTER.lat;
  const refLng = state.citizenLocation?.lng ?? DEFAULT_CENTER.lng;

  const filteredFacilities = useMemo(() => {
    return state.facilities
      .map((f) => ({
        ...f,
        distanceKm: calculateDistanceKm(refLat, refLng, f.lat, f.lng),
      }))
      .filter((f) => {
        if (categoryFilter !== 'ALL' && f.category !== categoryFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            f.name.toLowerCase().includes(q) ||
            f.address.toLowerCase().includes(q) ||
            f.category.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [state.facilities, categoryFilter, search, refLat, refLng]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#10162B] p-6">
        <div>
          <p className="text-xs font-medium text-violet-300">
            Simulated Sample Directory · {state.facilities.length} Safe Locations Mapped
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-50">
            Safe Shelters &amp; Emergency Facilities
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Women safety shelters, police stations, hospitals, emergency medical centres, and
            assistance hubs sorted by proximity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('safety-info')}
          className="min-h-[40px] rounded-xl border border-violet-500/40 bg-violet-950/35 px-4 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-900/40"
        >
          View Official Helplines &amp; Safety Guide
        </button>
      </div>

      {/* Search & Category Tabs */}
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-[#10162B] p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shelters, hospitals, police stations, or street..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_TABS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-violet-600 text-white'
                  : 'border border-slate-800 bg-slate-950/50 text-slate-300 hover:text-white'
              }`}
            >
              {cat === 'ALL' ? `All Facilities (${state.facilities.length})` : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Facility Cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredFacilities.map((fac) => (
          <div
            key={fac.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#10162B] p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-violet-300">{fac.category}</span>
                <span
                  className={`text-xs font-bold ${
                    fac.availability === 'Open 24/7' || fac.availability === 'Available'
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }`}
                >
                  {fac.availability}
                </span>
              </div>

              <h2 className="mt-1.5 text-base font-bold text-slate-100">{fac.name}</h2>
              <p className="mt-1 text-xs text-slate-400">{fac.address}</p>

              <div className="mt-4 space-y-1.5 border-t border-slate-800/80 pt-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Sample Contact</span>
                  <span className="font-mono-tabular flex items-center gap-1 text-slate-200">
                    <Phone className="h-3 w-3 text-violet-400" />
                    {fac.phone}
                  </span>
                </div>
                {fac.capacityInfo && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Capacity / Desk</span>
                    <span className="text-emerald-300">{fac.capacityInfo}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Approx. Distance</span>
                  <span className="font-mono-tabular font-semibold text-sky-300">
                    {fac.distanceKm} km
                  </span>
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-xs text-slate-300">
                <span className="font-semibold text-slate-200">Safety Instructions: </span>
                {fac.safetyInstructions}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3">
              <span className="font-mono-tabular text-[11px] text-slate-500">
                {fac.lat.toFixed(4)}, {fac.lng.toFixed(4)} · Sample Data
              </span>
              <button
                type="button"
                onClick={() => {
                  setFocusedMapCoord({ lat: fac.lat, lng: fac.lng, label: fac.name });
                  setActiveTab('map');
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-500"
              >
                <MapPin className="h-3.5 w-3.5" />
                Locate on Map
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredFacilities.length === 0 && (
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-8 text-center text-xs text-slate-400">
          <Building2 className="mx-auto mb-2 h-8 w-8 text-slate-600" />
          No safe facilities match your search query.
        </div>
      )}

      <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 text-xs text-slate-400">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
        <span>
          All listed shelter, hospital, and police addresses/phone numbers in this directory are
          simulated sample records for hackathon demonstration.
        </span>
      </div>
    </div>
  );
};
