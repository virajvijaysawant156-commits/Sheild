import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Crosshair,
  MapPin,
  Radio,
  ShieldAlert,
  Square,
  Users,
} from 'lucide-react';
import { useShield } from '../context/ShieldContext';
import {
  formatCoordinates,
  formatTimeAgo,
  formatTimestamp,
  getStatusStepIndex,
  requestBrowserGPS,
  STATUS_PROGRESSION,
} from '../utils/geo';

const STEP_LABELS: { title: string; subtitle: string }[] = [
  { title: 'SOS Alert Generated', subtitle: 'Emergency request created by citizen device' },
  { title: 'Alert Received', subtitle: 'Logged in S.H.I.E.L.D. Emergency Response Centre' },
  { title: 'Responder Acknowledged', subtitle: 'Duty responder verified alert details' },
  { title: 'Response Team Assigned', subtitle: 'Suitable unit allocated to incident' },
  { title: 'Assistance in Progress', subtitle: 'Simulated response team en route / on scene' },
  { title: 'Assistance Completed', subtitle: 'Safety assistance confirmed and closed' },
];

export const EmergencyTrackingView: React.FC = () => {
  const {
    state,
    updateActiveLocation,
    stopLocationSharing,
    setSosModalOpen,
    setActiveCitizenIncidentId,
    openIncidentInResponder,
  } = useShield();

  const [updatingGps, setUpdatingGps] = useState(false);
  const [gpsMsg, setGpsMsg] = useState<string | null>(null);

  // Track user's active SOS or allow selecting any SOS/user incident to inspect tracking
  const trackableIncidents = state.incidents.filter(
    (i) => i.isSOS || i.isUserSessionSOS || i.id === state.activeCitizenIncidentId
  );

  const trackedIncident =
    state.incidents.find((i) => i.id === state.activeCitizenIncidentId) ?? trackableIncidents[0];

  const assignedTeam = trackedIncident?.assignedTeamId
    ? state.teams.find((t) => t.id === trackedIncident.assignedTeamId)
    : null;

  const currentStepIdx = trackedIncident ? getStatusStepIndex(trackedIncident.status) : 0;

  const handleUpdateLocation = async () => {
    setUpdatingGps(true);
    setGpsMsg(null);
    const res = await requestBrowserGPS();
    setUpdatingGps(false);
    if (res.ok && res.location) {
      updateActiveLocation(res.location);
      setGpsMsg('GPS coordinates refreshed and synced to Responder View.');
    } else {
      setGpsMsg(res.errorMessage || 'Could not acquire GPS fix.');
    }
  };

  if (!trackedIncident) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-violet-400" />
        <h2 className="mt-3 text-lg font-bold text-slate-100">No Active SOS to Track</h2>
        <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
          Trigger an SOS emergency alert to track live responder acknowledgment, team assignment,
          and assistance milestones here.
        </p>
        <button
          type="button"
          onClick={() => setSosModalOpen(true)}
          className="mt-5 min-h-[44px] rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-500"
        >
          Trigger SOS Emergency
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Incident Selector */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-[#10162B] p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-violet-300">
            Real-Time Simulated Response Tracking
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-50">Emergency Tracking</h1>
          <p className="mt-1 text-xs text-slate-400">
            Status updates performed by responders in Responder View reflect here automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={trackedIncident.id}
            onChange={(e) => setActiveCitizenIncidentId(e.target.value)}
            aria-label="Select SOS incident to track"
            className="min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-100 focus:border-violet-500 focus:outline-none"
          >
            {trackableIncidents.map((inc) => (
              <option key={inc.id} value={inc.id}>
                {inc.id} · {inc.status}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => openIncidentInResponder(trackedIncident.id)}
            className="min-h-[40px] rounded-xl border border-violet-500/40 bg-violet-950/40 px-3.5 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-900/50"
          >
            Coordinate in Responder View
          </button>
        </div>
      </div>

      {/* Main Tracking Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 6-Stage Progression */}
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div>
              <span className="font-mono-tabular text-xs font-semibold text-slate-400">
                {trackedIncident.id}
              </span>
              <h2 className="mt-0.5 text-lg font-bold text-slate-100">{trackedIncident.title}</h2>
            </div>
            <div className="text-right">
              <span
                className={`text-xs font-bold ${
                  trackedIncident.status === 'Assistance Completed'
                    ? 'text-emerald-400'
                    : 'text-red-400'
                }`}
              >
                {trackedIncident.status}
              </span>
              <p className="font-mono-tabular text-xs text-slate-400">
                Updated {formatTimeAgo(trackedIncident.updatedAt)}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Response Progress</span>
              <span className="font-mono-tabular font-semibold text-violet-300">
                {Math.round(((currentStepIdx + 1) / STATUS_PROGRESSION.length) * 100)}% (Step{' '}
                {currentStepIdx + 1} of 6)
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-300 ${
                  trackedIncident.status === 'Assistance Completed'
                    ? 'bg-emerald-500'
                    : 'bg-violet-500'
                }`}
                style={{
                  width: `${((currentStepIdx + 1) / STATUS_PROGRESSION.length) * 100}%`,
                }}
              />
            </div>
          </div>

          {/* Step List */}
          <ol className="mt-6 space-y-4">
            {STEP_LABELS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              return (
                <li key={step.title} className="flex items-start gap-3.5">
                  <div
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${
                      reached
                        ? trackedIncident.status === 'Assistance Completed'
                          ? 'border-emerald-500 bg-emerald-600/20 text-emerald-300'
                          : 'border-violet-500 bg-violet-600/25 text-violet-200'
                        : 'border-slate-700 bg-slate-900 text-slate-500'
                    }`}
                  >
                    {reached ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>
                  <div className="flex-1 border-b border-slate-800/60 pb-3 last:border-b-0">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-sm font-semibold ${
                          reached ? 'text-slate-100' : 'text-slate-500'
                        }`}
                      >
                        {idx + 1}. {step.title}
                      </p>
                      {isCurrent && (
                        <span className="text-xs font-semibold text-violet-300">Current Stage</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">{step.subtitle}</p>
                  </div>
                </li>
              );
            })}
          </ol>

          <p className="mt-4 rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-xs text-slate-400">
            Note: Status milestones represent simulated responder workflow progression and do not
            track real-world emergency vehicles.
          </p>
        </div>

        {/* Shared Location & Assigned Team Card */}
        <div className="space-y-6 lg:col-span-5">
          {/* Assigned Response Team */}
          <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-violet-400" />
              <h3 className="text-base font-semibold text-slate-100">Assigned Response Team</h3>
            </div>

            {assignedTeam ? (
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
                  <p className="text-sm font-bold text-slate-50">{assignedTeam.name}</p>
                  <p className="mt-0.5 text-slate-300">
                    {assignedTeam.callSign} · {assignedTeam.type}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-slate-300">
                    <span>Assignment Status</span>
                    <span className="font-semibold text-emerald-400">{assignedTeam.status}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-slate-400">
                    <span>Simulated Sector</span>
                    <span>{assignedTeam.location.areaLabel}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-slate-400">
                    <span>Personnel</span>
                    <span className="font-mono-tabular">{assignedTeam.personnelCount} officers</span>
                  </div>
                </div>
              </div>
            ) : trackedIncident.status === 'Assistance Completed' ? (
              <p className="mt-3 text-xs text-emerald-300">
                Assistance completed. Assigned team was released back to Available pool.
              </p>
            ) : (
              <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 text-xs text-amber-200">
                <p className="font-semibold">
                  {trackedIncident.shortageWarning
                    ? 'Resource Shortage — Awaiting Reallocation'
                    : 'Awaiting Team Assignment'}
                </p>
                <p className="mt-1 text-slate-300">
                  Requires: {trackedIncident.requiredResourceType}. Responders are reviewing active
                  deployments.
                </p>
              </div>
            )}
          </div>

          {/* Shared Location Details */}
          <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-sky-400" />
                <h3 className="text-base font-semibold text-slate-100">Shared Location</h3>
              </div>
              <span className="text-xs font-semibold text-sky-300">
                {trackedIncident.location.source}
              </span>
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Coordinates</span>
                <span className="font-mono-tabular font-semibold text-slate-100">
                  {formatCoordinates(trackedIncident.location.lat, trackedIncident.location.lng)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Accuracy</span>
                <span className="font-mono-tabular text-slate-200">
                  {trackedIncident.location.accuracyMeters !== null
                    ? `±${trackedIncident.location.accuracyMeters} m`
                    : 'Manual selection'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Location Label</span>
                <span className="max-w-[200px] truncate text-right text-slate-200">
                  {trackedIncident.location.addressLabel}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Last Updated</span>
                <span className="font-mono-tabular flex items-center gap-1 text-slate-300">
                  <Clock className="h-3 w-3" />
                  {formatTimestamp(trackedIncident.updatedAt)}
                </span>
              </div>
            </div>

            {gpsMsg && <p className="mt-3 text-xs text-sky-300">{gpsMsg}</p>}

            {trackedIncident.status !== 'Assistance Completed' && (
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleUpdateLocation}
                  disabled={updatingGps}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                >
                  <Crosshair className="h-4 w-4" />
                  {updatingGps ? 'Refreshing GPS...' : 'Send Fresh GPS Coordinate'}
                </button>
                {state.locationSharingActive && (
                  <button
                    type="button"
                    onClick={stopLocationSharing}
                    className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                  >
                    <Square className="h-3.5 w-3.5 text-red-400" />
                    Stop Live Location Sharing
                  </button>
                )}
              </div>
            )}

            <div className="mt-4 flex items-center gap-2 border-t border-slate-800 pt-3 text-xs text-slate-400">
              <Radio className="h-3.5 w-3.5 text-violet-400" />
              <span>
                Trusted contacts notified:{' '}
                <strong className="text-slate-200">
                  {state.notifications.filter((n) => n.incidentId === trackedIncident.id).length}
                </strong>{' '}
                (simulated)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
