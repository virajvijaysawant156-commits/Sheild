import React from 'react';
import {
  ArrowRight,
  Crosshair,
  FileWarning,
  HeartHandshake,
  MapPin,
  Navigation,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useShield } from '../context/ShieldContext';
import {
  calculateDistanceKm,
  DEFAULT_CENTER,
  formatCoordinates,
  formatTimeAgo,
  getStatusStepIndex,
} from '../utils/geo';

export const CitizenDashboard: React.FC = () => {
  const { state, setSosModalOpen, setActiveTab, setFocusedMapCoord } = useShield();

  const activeSos = state.incidents.find((i) => i.id === state.activeCitizenIncidentId);
  const primaryContact = state.contacts.find((c) => c.isPrimary) ?? state.contacts[0];

  const refLat = state.citizenLocation?.lat ?? DEFAULT_CENTER.lat;
  const refLng = state.citizenLocation?.lng ?? DEFAULT_CENTER.lng;

  const nearestFacilities = [...state.facilities]
    .map((f) => ({
      ...f,
      distanceKm: calculateDistanceKm(refLat, refLng, f.lat, f.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 4);

  // Privacy-safe public advisories (never expose personal reporter identity or other women's active SOS coordinates)
  const recentPublicAdvisories = state.incidents
    .filter((i) => !i.isSOS)
    .slice(0, 4);

  const safetyTips = [
    'Keep live location sharing enabled only when travelling late or entering unfamiliar zones.',
    'Identify the nearest 24/7 Women Safety Shelter or Police Outpost along your daily commute.',
    'Use anonymous incident reporting to flag unlit streets, broken lights, or suspicious activity.',
  ];

  return (
    <div className="space-y-6">
      {/* Hero Emergency Command Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Prominent SOS Action Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-red-500/30 bg-gradient-to-br from-[#16122B] via-[#12162C] to-[#0D1324] p-6 lg:col-span-7">
          <div className="space-y-2">
            <p className="text-xs font-medium text-violet-300">
              Smart Help, Immediate Emergency Location &amp; Defence · Your Safety. Our Priority.
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
              Women Safety Dashboard
            </h1>
            <p className="max-w-xl text-sm text-slate-300">
              Press SOS to share your GPS or pinned location, alert trusted contacts, and connect
              with the simulated Emergency Response Centre.
            </p>
          </div>

          <div className="mt-6 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => setSosModalOpen(true)}
              className="inline-flex min-h-[60px] flex-1 items-center justify-center gap-3 rounded-2xl bg-red-600 px-6 py-4 text-lg font-extrabold text-white shadow-xl shadow-red-950/50 transition-transform duration-150 hover:bg-red-500 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-400"
            >
              <ShieldAlert className="h-7 w-7" />
              <span>TRIGGER SOS EMERGENCY</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className="inline-flex min-h-[60px] items-center justify-center gap-2 rounded-2xl border border-violet-500/40 bg-violet-950/40 px-5 py-3 text-sm font-semibold text-violet-200 transition-colors hover:bg-violet-900/50"
            >
              <FileWarning className="h-5 w-5" />
              <span>Report Unsafe Location</span>
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
            <span>
              Prototype Simulation · Does not contact real police or emergency hotlines
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('safety-info')}
              className="font-semibold text-violet-300 hover:text-violet-200"
            >
              Verified Helplines &amp; Safety Guide
            </button>
          </div>
        </div>

        {/* Status & Location Sharing Summary */}
        <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-800 bg-[#10162B] p-6 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Current Safety Status</span>
              {activeSos && activeSos.status !== 'Assistance Completed' ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-400">
                  <ShieldAlert className="h-4 w-4" />
                  Active SOS ({activeSos.status})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                  Normal Monitoring
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <p className="text-xs text-slate-400">Location Sharing</p>
                <p
                  className={`mt-1 text-sm font-semibold ${
                    state.locationSharingActive ? 'text-sky-300' : 'text-slate-300'
                  }`}
                >
                  {state.locationSharingActive ? 'Active' : 'Paused'}
                </p>
                <p className="font-mono-tabular mt-1 text-xs text-slate-400">
                  {state.citizenLocation
                    ? `${state.citizenLocation.source} · ${formatCoordinates(
                        state.citizenLocation.lat,
                        state.citizenLocation.lng
                      )}`
                    : 'Not shared'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <p className="text-xs text-slate-400">Trusted Contacts</p>
                <p className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100">
                  {state.contacts.length} configured
                </p>
                <p className="mt-1 truncate text-xs text-slate-400">
                  {primaryContact ? `Primary: ${primaryContact.name}` : 'Add contact'}
                </p>
              </div>
            </div>

            {activeSos ? (
              <div className="rounded-xl border border-violet-500/40 bg-violet-950/25 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-tabular font-semibold text-violet-200">
                    {activeSos.id}
                  </span>
                  <span className="text-slate-300">
                    Step {getStatusStepIndex(activeSos.status) + 1} of 6
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-white">{activeSos.status}</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('tracking')}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 hover:text-violet-200"
                >
                  <span>Open Live Tracking</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 text-xs text-slate-300">
                No active SOS alert. You can share your GPS location explicitly or pre-check nearby
                shelters before starting your journey.
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => setActiveTab('sos')}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600/20 px-3 py-2 text-xs font-semibold text-blue-300 hover:bg-blue-600/30"
            >
              <Crosshair className="h-4 w-4" />
              Location Controls
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('contacts')}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              <Users className="h-4 w-4" />
              Trusted Contacts
            </button>
          </div>
        </div>
      </div>

      {/* Middle Section: Nearby Safe Facilities + Recent Anonymized Advisories */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Nearby Safe Shelters, Hospitals &amp; Police
              </h2>
              <p className="text-xs text-slate-400">
                Simulated sample facilities sorted by proximity to{' '}
                {state.citizenLocation ? 'your shared location' : 'Central Metro hub'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('facilities')}
              className="shrink-0 text-xs font-semibold text-violet-300 hover:text-violet-200"
            >
              View All ({state.facilities.length})
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-800/80">
            {nearestFacilities.map((fac) => (
              <div
                key={fac.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-100">{fac.name}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {fac.category} · {fac.availability}
                    {fac.capacityInfo ? ` · ${fac.capacityInfo}` : ''}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{fac.address}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-emerald-400">
                    {fac.distanceKm} km
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFocusedMapCoord({ lat: fac.lat, lng: fac.lng, label: fac.name });
                      setActiveTab('map');
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <MapPin className="h-3.5 w-3.5 text-violet-400" />
                    Map
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Advisories & Safety Tips */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-100">
                Recent Community Safety Reports
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('report')}
                className="text-xs font-semibold text-violet-300 hover:text-violet-200"
              >
                Submit Report
              </button>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Privacy-protected view · Reporter identities and personal SOS coordinates are hidden
            </p>

            <div className="mt-4 divide-y divide-slate-800/80">
              {recentPublicAdvisories.map((inc) => (
                <div key={inc.id} className="py-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-amber-300">{inc.category}</span>
                    <span className="font-mono-tabular text-slate-500">
                      {formatTimeAgo(inc.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-100">{inc.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {inc.location.addressLabel} · Status: {inc.status}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
            <div className="flex items-center gap-2">
              <HeartHandshake className="h-4 w-4 text-violet-400" />
              <h2 className="text-base font-semibold text-slate-100">Practical Safety Tips</h2>
            </div>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-300">
              {safetyTips.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
              <span className="flex items-center gap-1.5 text-slate-400">
                <PhoneCall className="h-3.5 w-3.5 text-emerald-400" />
                Official Emergency (India): 112 / 1091 / 181
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('safety-info')}
                className="inline-flex items-center gap-1 font-semibold text-violet-300 hover:text-violet-200"
              >
                <Navigation className="h-3.5 w-3.5" />
                Guide
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
