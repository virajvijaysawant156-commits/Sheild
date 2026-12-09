import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  MapPin,
  Navigation,
  ShieldAlert,
  Square,
  Users,
} from 'lucide-react';
import { useShield } from '../context/ShieldContext';
import { formatCoordinates, formatTimeAgo, requestBrowserGPS } from '../utils/geo';

export const SOSEmergencyView: React.FC = () => {
  const {
    state,
    setSosModalOpen,
    setActiveTab,
    updateActiveLocation,
    stopLocationSharing,
  } = useShield();

  const [updatingGps, setUpdatingGps] = useState(false);
  const [autoIntervalActive, setAutoIntervalActive] = useState(false);
  const [gpsFeedback, setGpsFeedback] = useState<string | null>(null);

  const activeSos = state.incidents.find((i) => i.id === state.activeCitizenIncidentId);

  const handleExplicitLocationUpdate = async () => {
    setUpdatingGps(true);
    setGpsFeedback(null);
    const res = await requestBrowserGPS();
    setUpdatingGps(false);
    if (res.ok && res.location) {
      updateActiveLocation(res.location);
      setGpsFeedback('Device GPS coordinates updated and shared with Response Centre.');
    } else {
      setGpsFeedback(
        res.errorMessage || 'Unable to read GPS. Use the SOS modal or map to update manually.'
      );
    }
  };

  useEffect(() => {
    if (!autoIntervalActive || !state.locationSharingActive) return;
    const timer = window.setInterval(async () => {
      const res = await requestBrowserGPS();
      if (res.ok && res.location) {
        updateActiveLocation(res.location);
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [autoIntervalActive, state.locationSharingActive, updateActiveLocation]);

  return (
    <div className="space-y-6">
      {/* Main SOS Trigger Panel */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-red-500/30 bg-[#10162B] p-6 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-red-400">
              Immediate Women Safety Dispatch · Simulated Prototype
            </p>
            <h1 className="mt-1.5 text-2xl font-bold text-slate-50 sm:text-3xl">
              SOS Emergency Response
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
              Triggering SOS requests explicit GPS permission (or lets you pin a location on the
              map), assigns Critical priority, alerts your trusted contacts, and dispatches a live
              alert to the S.H.I.E.L.D. Response Centre.
            </p>
          </div>

          <div className="my-8 flex flex-col items-center justify-center rounded-2xl border border-slate-800/80 bg-slate-950/60 p-6 text-center">
            <button
              type="button"
              onClick={() => setSosModalOpen(true)}
              className="group flex h-40 w-40 flex-col items-center justify-center rounded-full border-4 border-red-400/40 bg-red-600 text-white shadow-2xl shadow-red-900/50 transition-transform duration-150 hover:scale-[1.03] hover:bg-red-500 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-400"
            >
              <ShieldAlert className="h-10 w-10" />
              <span className="mt-2 text-2xl font-extrabold tracking-tight">SOS</span>
              <span className="mt-0.5 text-xs font-medium text-red-100">Tap for Help</span>
            </button>
            <p className="mt-4 text-xs text-slate-400">
              Confirmation dialog opens before dispatching · Zero silent location collection
            </p>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5 text-xs text-amber-200">
            This system is a simulated demonstration for Hackathon Track 01. It does not contact
            real police, ambulances, or emergency hotlines. In a real emergency, dial official
            services (112 / 1091 / 911).
          </div>
        </div>

        {/* Live Location Sharing & Active SOS Control */}
        <div className="flex flex-col justify-between space-y-5 rounded-2xl border border-slate-800 bg-[#10162B] p-6 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-100">Live Location Sharing</h2>
              <span
                className={`text-xs font-semibold ${
                  state.locationSharingActive ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                {state.locationSharingActive ? 'Sharing Active' : 'Sharing Inactive'}
              </span>
            </div>

            {state.citizenLocation ? (
              <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Coordinates</span>
                  <span className="font-mono-tabular font-semibold text-slate-100">
                    {formatCoordinates(state.citizenLocation.lat, state.citizenLocation.lng)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Location Source</span>
                  <span className="font-semibold text-sky-300">{state.citizenLocation.source}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Accuracy</span>
                  <span className="font-mono-tabular text-slate-200">
                    {state.citizenLocation.accuracyMeters !== null
                      ? `±${state.citizenLocation.accuracyMeters} m`
                      : 'Manual pin'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Last Updated</span>
                  <span className="font-mono-tabular text-slate-200">
                    {formatTimeAgo(state.citizenLocation.updatedAt)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 text-xs text-slate-400">
                No location is currently being shared. Trigger SOS or explicitly click &quot;Share
                Current GPS Location&quot; below.
              </div>
            )}

            {gpsFeedback && (
              <p className="rounded-lg border border-slate-700 bg-slate-900 p-2.5 text-xs text-slate-200">
                {gpsFeedback}
              </p>
            )}

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleExplicitLocationUpdate}
                disabled={updatingGps}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
              >
                <Crosshair className="h-4 w-4" />
                {updatingGps ? 'Requesting GPS...' : 'Share / Update GPS Location Now'}
              </button>

              {state.locationSharingActive && (
                <>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={autoIntervalActive}
                      onChange={(e) => setAutoIntervalActive(e.target.checked)}
                      className="h-4 w-4 accent-violet-600"
                    />
                    <span>Auto-refresh GPS every 15s while SOS is active</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoIntervalActive(false);
                      stopLocationSharing();
                    }}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-950/60"
                  >
                    <Square className="h-4 w-4" />
                    Stop Location Sharing
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Active SOS Quick Summary */}
          <div className="border-t border-slate-800 pt-4">
            {activeSos ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-tabular font-semibold text-red-400">
                    Active Alert: {activeSos.id}
                  </span>
                  <span className="text-slate-300">{activeSos.status}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('tracking')}
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                >
                  <Navigation className="h-4 w-4" />
                  View Live Emergency Tracking
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-violet-400" />
                  {state.contacts.length} trusted contacts ready
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('contacts')}
                  className="font-medium text-violet-300 hover:text-violet-200"
                >
                  Manage Contacts
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Simulated Trusted Contact Notification History */}
      <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Simulated Trusted Contact Notifications
            </h2>
            <p className="text-xs text-slate-400">
              Alerts logged whenever SOS is activated (no real SMS or calls are placed).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <MapPin className="h-4 w-4 text-violet-400" />
            Open Safety Map
          </button>
        </div>

        <div className="mt-4 divide-y divide-slate-800/80">
          {state.notifications.slice(0, 6).map((ntf) => (
            <div
              key={ntf.id}
              className="flex flex-col justify-between gap-2 py-3 text-xs sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-medium text-slate-100">
                  {ntf.contactName} ({ntf.relationship}) ·{' '}
                  <span className="font-mono-tabular text-slate-400">{ntf.contactPhone}</span>
                </p>
                <p className="mt-0.5 text-slate-400">{ntf.messagePreview}</p>
              </div>
              <div className="shrink-0 text-left sm:text-right">
                <span className="font-semibold text-emerald-400">{ntf.status}</span>
                <p className="font-mono-tabular mt-0.5 text-slate-500">
                  {formatTimeAgo(ntf.sentAt)}
                </p>
              </div>
            </div>
          ))}
          {state.notifications.length === 0 && (
            <p className="py-4 text-xs text-slate-400">
              No simulated notifications sent yet. Trigger an SOS alert to notify your trusted
              contacts.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
