import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  MapPin,
  Navigation,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useShield } from '../context/ShieldContext';
import { GeoLocation, Incident, IncidentCategory, ResourceType } from '../types/shield';
import { DEFAULT_CENTER, formatCoordinates, requestBrowserGPS } from '../utils/geo';
import { LeafletMap } from './LeafletMap';

const SIMULATED_PRESETS: { label: string; lat: number; lng: number }[] = [
  { label: 'Simulated: Metro North Gate', lat: 12.9786, lng: 77.5915 },
  { label: 'Simulated: University Hostel Lane', lat: 12.9669, lng: 77.5841 },
  { label: 'Simulated: Central Transit Interchange', lat: 12.9739, lng: 77.6012 },
];

export const SOSModal: React.FC = () => {
  const {
    state,
    sosModalOpen,
    setSosModalOpen,
    triggerSOS,
    setActiveTab,
    openIncidentInResponder,
  } = useShield();

  const [gpsStatus, setGpsStatus] = useState<'idle' | 'requesting' | 'granted' | 'denied'>('idle');
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<GeoLocation | null>(null);
  const [manualMode, setManualMode] = useState(false);

  const [category, setCategory] = useState<IncidentCategory>('SOS Emergency');
  const [requiredResourceType, setRequiredResourceType] = useState<ResourceType>(
    'Women Safety Response Team'
  );
  const [note, setNote] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [reporterName, setReporterName] = useState('Aarohi Sharma');
  const [reporterPhone, setReporterPhone] = useState('+91 98450-88120');
  const [shareContinuously, setShareContinuously] = useState(true);

  const [dispatchedIncident, setDispatchedIncident] = useState<Incident | null>(null);

  if (!sosModalOpen) return null;

  const handleClose = () => {
    setSosModalOpen(false);
    setDispatchedIncident(null);
    setGpsError(null);
  };

  const handleRequestGPS = async () => {
    setGpsStatus('requesting');
    setGpsError(null);
    const res = await requestBrowserGPS();
    if (res.ok && res.location) {
      setSelectedLocation(res.location);
      setGpsStatus('granted');
      setManualMode(false);
    } else {
      setGpsStatus('denied');
      setGpsError(
        res.errorMessage ||
          'GPS permission denied. Please pin your location manually on the map or choose a clearly labeled simulated location.'
      );
      setManualMode(true);
    }
  };

  const handleMapSelect = (lat: number, lng: number) => {
    setSelectedLocation({
      lat,
      lng,
      accuracyMeters: null,
      source: 'Manual',
      addressLabel: 'Manually Pinned Location on Map',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSelectSimulated = (preset: { label: string; lat: number; lng: number }) => {
    setSelectedLocation({
      lat: preset.lat,
      lng: preset.lng,
      accuracyMeters: 25,
      source: 'Simulated',
      addressLabel: `${preset.label} (Demo Coordinates — Not Real GPS)`,
      updatedAt: new Date().toISOString(),
    });
    setGpsError(null);
  };

  const handleConfirmSOS = () => {
    if (!selectedLocation) return;
    const created = triggerSOS({
      location: selectedLocation,
      category,
      requiredResourceType,
      title: `Emergency SOS · ${selectedLocation.addressLabel}`,
      description:
        note.trim() ||
        'Immediate women safety SOS triggered by citizen. Priority Critical assigned automatically.',
      anonymous,
      reporterName,
      reporterPhone,
      shareLocationContinuously: shareContinuously,
    });
    setDispatchedIncident(created);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sos-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-red-500/40 bg-[#0D1324] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600/20 text-red-400">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2 id="sos-modal-title" className="text-lg font-bold text-slate-50">
                {dispatchedIncident ? 'SOS Alert Dispatched' : 'Confirm Emergency SOS Alert'}
              </h2>
              <p className="text-xs text-slate-400">
                Simulated Hackathon Prototype · Does not contact real police or emergency services
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label="Close SOS dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        {dispatchedIncident ? (
          <div className="space-y-5 p-6">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-emerald-200">
                    Critical SOS Incident Created & Sent to Simulated Response Centre
                  </p>
                  <p className="text-xs text-slate-300">
                    Incident ID{' '}
                    <span className="font-mono-tabular font-semibold text-white">
                      {dispatchedIncident.id}
                    </span>{' '}
                    · Priority: <span className="font-semibold text-red-400">Critical</span> ·
                    Location Source:{' '}
                    <span className="font-semibold text-sky-300">
                      {dispatchedIncident.location.source}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Shared Coordinates</p>
                <p className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100">
                  {formatCoordinates(
                    dispatchedIncident.location.lat,
                    dispatchedIncident.location.lng
                  )}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {dispatchedIncident.location.addressLabel}
                </p>
                {dispatchedIncident.location.accuracyMeters !== null && (
                  <p className="font-mono-tabular mt-1 text-xs text-slate-400">
                    Accuracy: ±{dispatchedIncident.location.accuracyMeters} m
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Trusted Contacts Notified (Simulated)</p>
                <p className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100">
                  {state.contacts.length} contact(s) alerted
                </p>
                <ul className="mt-2 space-y-1 text-xs text-slate-300">
                  {state.contacts.slice(0, 3).map((c) => (
                    <li key={c.id} className="truncate">
                      {c.name} ({c.relationship}) · Simulated Alert Sent
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {dispatchedIncident.shortageWarning && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3.5 text-xs text-amber-200">
                <strong className="font-semibold">Resource Shortage Detected:</strong>{' '}
                {dispatchedIncident.shortageNote}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800 pt-4">
              <button
                onClick={() => {
                  handleClose();
                  setActiveTab('tracking');
                }}
                className="min-h-[44px] rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500"
              >
                Track Emergency Progress
              </button>
              <button
                onClick={() => {
                  const id = dispatchedIncident.id;
                  handleClose();
                  openIncidentInResponder(id);
                }}
                className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:bg-slate-700"
              >
                Open in Responder View
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5 p-6">
            {/* Simulation disclaimer */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3.5 text-xs text-amber-200">
              <strong className="font-semibold">Prototype Notice:</strong> Pressing confirm logs a
              simulated Critical SOS in this application and displays simulated trusted-contact
              alerts. It does <strong>not</strong> dial 112/1091/911 or contact real authorities.
            </div>

            {/* Step 1: Explicit Location Permission */}
            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    1. Capture Emergency Location (Explicit Permission)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Grant browser GPS permission, or pin manually / choose a simulated demo location.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleRequestGPS}
                    disabled={gpsStatus === 'requesting'}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
                  >
                    <Crosshair className="h-4 w-4" />
                    {gpsStatus === 'requesting' ? 'Requesting GPS...' : 'Use Device GPS'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualMode((v) => !v)}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
                  >
                    <MapPin className="h-4 w-4" />
                    {manualMode ? 'Hide Map Picker' : 'Pick on Map'}
                  </button>
                </div>
              </div>

              {gpsError && (
                <div className="rounded-lg border border-orange-500/30 bg-orange-950/30 p-3 text-xs text-orange-200">
                  {gpsError}
                </div>
              )}

              {/* Simulated presets clearly marked */}
              <div className="space-y-1.5">
                <p className="text-xs text-slate-400">
                  Or select clearly labeled simulated coordinates for testing:
                </p>
                <div className="flex flex-wrap gap-2">
                  {SIMULATED_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleSelectSimulated(preset)}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 transition-colors hover:border-violet-500/50 hover:text-white"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {manualMode && (
                <div className="pt-1">
                  <LeafletMap
                    viewMode="citizen"
                    selectionMode
                    selectedPoint={
                      selectedLocation
                        ? { lat: selectedLocation.lat, lng: selectedLocation.lng }
                        : { lat: DEFAULT_CENTER.lat, lng: DEFAULT_CENTER.lng }
                    }
                    onSelectPoint={handleMapSelect}
                    heightClass="h-[220px]"
                  />
                </div>
              )}

              {selectedLocation && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Navigation className="h-4 w-4 text-sky-400" />
                    <span className="font-medium text-slate-100">
                      {selectedLocation.addressLabel}
                    </span>
                  </div>
                  <div className="font-mono-tabular text-slate-300">
                    Source: <strong className="text-sky-300">{selectedLocation.source}</strong> ·{' '}
                    {formatCoordinates(selectedLocation.lat, selectedLocation.lng)}
                    {selectedLocation.accuracyMeters !== null
                      ? ` · ±${selectedLocation.accuracyMeters}m`
                      : ''}
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Alert Details */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Emergency Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as IncidentCategory)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 focus:border-violet-500 focus:outline-none"
                >
                  <option value="SOS Emergency">SOS Emergency</option>
                  <option value="Stalking">Stalking / Being Followed</option>
                  <option value="Threats or Intimidation">Threats or Intimidation</option>
                  <option value="Harassment">Harassment</option>
                  <option value="Unsafe Public Location">Unsafe Public Location</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Primary Team Needed
                </label>
                <select
                  value={requiredResourceType}
                  onChange={(e) => setRequiredResourceType(e.target.value as ResourceType)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 focus:border-violet-500 focus:outline-none"
                >
                  <option value="Women Safety Response Team">Women Safety Response Team</option>
                  <option value="Police Response Team">Police Response Team</option>
                  <option value="Emergency Medical Team">Emergency Medical Team</option>
                  <option value="Support and Assistance Team">Support and Assistance Team</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Quick Situation Note (Optional)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Walking alone near dark exit, someone following..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
              />
            </div>

            {/* Reporter Privacy & Live Location Sharing */}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-xs">
                <input
                  type="checkbox"
                  checked={shareContinuously}
                  onChange={(e) => setShareContinuously(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-violet-600"
                />
                <span>
                  <strong className="block text-slate-100">Enable Live Location Updates</strong>
                  <span className="text-slate-400">
                    Allow explicit location updates while SOS is active. You can stop anytime.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-xs">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-violet-600"
                />
                <span>
                  <strong className="block text-slate-100">Protect Identity (Anonymous)</strong>
                  <span className="text-slate-400">
                    Hide name and phone from responder incident view.
                  </span>
                </span>
              </label>
            </div>

            {!anonymous && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Your Name</label>
                  <input
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Contact Number</label>
                  <input
                    type="text"
                    value={reporterPhone}
                    onChange={(e) => setReporterPhone(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-3 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-violet-400" />
                <span>
                  Will notify <strong>{state.contacts.length}</strong> trusted contact(s) (simulated)
                </span>
              </div>
              <span className="font-semibold text-red-400">Priority: Critical</span>
            </div>

            {/* Footer actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedLocation}
                onClick={handleConfirmSOS}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-red-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-red-900/30 transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <AlertTriangle className="h-4 w-4" />
                {selectedLocation
                  ? 'Confirm & Dispatch SOS Alert'
                  : 'Select Location Above First'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
