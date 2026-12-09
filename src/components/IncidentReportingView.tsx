import React, { useState } from 'react';
import { CheckCircle2, Crosshair, EyeOff, FileWarning, MapPin } from 'lucide-react';
import { useShield } from '../context/ShieldContext';
import {
  GeoLocation,
  IncidentCategory,
  IncidentPriority,
  ResourceType,
} from '../types/shield';
import { DEFAULT_CENTER, formatCoordinates, formatTimeAgo, requestBrowserGPS } from '../utils/geo';
import { LeafletMap } from './LeafletMap';

const CATEGORIES: IncidentCategory[] = [
  'Harassment',
  'Stalking',
  'Unsafe Public Location',
  'Suspicious Activity',
  'Threats or Intimidation',
  'Missing Person',
  'Other Safety Concern',
];

export const IncidentReportingView: React.FC = () => {
  const { state, viewMode, submitIncidentReport, openIncidentInResponder } = useShield();

  const [category, setCategory] = useState<IncidentCategory>('Unsafe Public Location');
  const [priority, setPriority] = useState<IncidentPriority>('Medium');
  const [requiredResourceType, setRequiredResourceType] = useState<ResourceType>(
    'Women Safety Response Team'
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [addressLabel, setAddressLabel] = useState('');
  const [occurredAt, setOccurredAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [anonymous, setAnonymous] = useState(true);
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');

  const [location, setLocation] = useState<GeoLocation>({
    lat: DEFAULT_CENTER.lat,
    lng: DEFAULT_CENTER.lng,
    accuracyMeters: null,
    source: 'Simulated',
    addressLabel: 'Central Metro Demo Zone (Click map or use GPS)',
    updatedAt: new Date().toISOString(),
  });

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleUseGPS = async () => {
    setGpsLoading(true);
    setGpsError(null);
    const res = await requestBrowserGPS();
    setGpsLoading(false);
    if (res.ok && res.location) {
      setLocation(res.location);
      if (!addressLabel.trim()) setAddressLabel('Device GPS Location');
    } else {
      setGpsError(
        res.errorMessage || 'GPS permission denied. Click on the map below to pin the location.'
      );
    }
  };

  const handleMapClick = (lat: number, lng: number) => {
    setLocation({
      lat,
      lng,
      accuracyMeters: null,
      source: 'Manual',
      addressLabel: addressLabel.trim() || 'Manually Selected Map Point',
      updatedAt: new Date().toISOString(),
    });
    setGpsError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 5) {
      setFormError('Please enter a brief incident summary (at least 5 characters).');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Please describe the safety concern (at least 10 characters).');
      return;
    }
    if (!anonymous && (!reporterName.trim() || !reporterPhone.trim())) {
      setFormError('Please provide your name and phone number, or switch to Anonymous reporting.');
      return;
    }

    const created = submitIncidentReport({
      category,
      priority,
      title,
      description,
      location: {
        ...location,
        addressLabel: addressLabel.trim() || location.addressLabel,
      },
      anonymous,
      reporterName: anonymous ? undefined : reporterName,
      reporterPhone: anonymous ? undefined : reporterPhone,
      requiredResourceType,
      occurredAt: occurredAt ? new Date(occurredAt).toISOString() : undefined,
    });

    setSubmittedId(created.id);
    setTitle('');
    setDescription('');
    setAddressLabel('');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-violet-300">
              Women Safety Incident &amp; Unsafe Zone Reporting
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-50">Report Safety Concern</h1>
            <p className="mt-1 text-xs text-slate-400">
              All reports are routed to the Responder Dashboard. Anonymous submissions never expose
              personal details.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <EyeOff className="h-4 w-4 text-violet-400" />
            <span>Confidentiality Protected</span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-800 bg-[#10162B] p-6 lg:col-span-7"
        >
          {submittedId && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4 text-xs text-emerald-200">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                <span>
                  Report <strong className="font-mono-tabular text-white">{submittedId}</strong>{' '}
                  submitted and visible in the Responder Dashboard.
                </span>
              </div>
              <button
                type="button"
                onClick={() => openIncidentInResponder(submittedId)}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
              >
                Review in Responder View
              </button>
            </div>
          )}

          {formError && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Incident Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as IncidentCategory)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 focus:border-violet-500 focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Estimated Urgency / Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as IncidentPriority)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 focus:border-violet-500 focus:outline-none"
              >
                <option value="Critical">Critical (Immediate Threat)</option>
                <option value="High">High (Urgent Attention)</option>
                <option value="Medium">Medium (Patrol / Audit)</option>
                <option value="Low">Low (Preventive Advisory)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Date &amp; Time of Incident
              </label>
              <input
                type="datetime-local"
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                className="font-mono-tabular w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Recommended Response Team
              </label>
              <select
                value={requiredResourceType}
                onChange={(e) => setRequiredResourceType(e.target.value as ResourceType)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 focus:border-violet-500 focus:outline-none"
              >
                <option value="Women Safety Response Team">Women Safety Response Team</option>
                <option value="Police Response Team">Police Response Team</option>
                <option value="Support and Assistance Team">Support and Assistance Team</option>
                <option value="Emergency Medical Team">Emergency Medical Team</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Incident Summary Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Unlit pedestrian subway with broken lights near Gate 3"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Detailed Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened, landmark details, lighting, or suspicious behaviour..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
            />
          </div>

          {/* Location Picker */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">
                Incident Location ({location.source})
              </span>
              <button
                type="button"
                onClick={handleUseGPS}
                disabled={gpsLoading}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
              >
                <Crosshair className="h-3.5 w-3.5" />
                {gpsLoading ? 'Locating...' : 'Capture GPS'}
              </button>
            </div>

            {gpsError && <p className="text-xs text-orange-300">{gpsError}</p>}

            <input
              type="text"
              value={addressLabel}
              onChange={(e) => setAddressLabel(e.target.value)}
              placeholder="Landmark or street name (optional)"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
            />

            <LeafletMap
              viewMode="citizen"
              selectionMode
              selectedPoint={{ lat: location.lat, lng: location.lng }}
              onSelectPoint={handleMapClick}
              heightClass="h-[220px]"
            />

            <p className="font-mono-tabular flex items-center gap-1.5 text-xs text-slate-400">
              <MapPin className="h-3.5 w-3.5 text-violet-400" />
              Selected: {formatCoordinates(location.lat, location.lng)} · Source: {location.source}
            </p>
          </div>

          {/* Anonymous vs Identified */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">Reporting Mode</span>
              <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => setAnonymous(true)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    anonymous ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Anonymous Report
                </button>
                <button
                  type="button"
                  onClick={() => setAnonymous(false)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    !anonymous ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Identified Report
                </button>
              </div>
            </div>

            {anonymous ? (
              <p className="text-xs text-slate-400">
                Your name and phone number are not collected or stored. Responders see
                &quot;Anonymous Reporter (Protected)&quot;.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Full Name"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
                />
                <input
                  type="text"
                  value={reporterPhone}
                  onChange={(e) => setReporterPhone(e.target.value)}
                  placeholder="Phone Number (Responder Only)"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-violet-500"
          >
            <FileWarning className="h-4 w-4" />
            Submit Safety Report
          </button>
        </form>

        {/* Recent Reports Feed (Respecting Privacy) */}
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-100">Submitted Safety Reports</h2>
          <p className="mt-1 text-xs text-slate-400">
            {viewMode === 'citizen'
              ? 'Public view hides reporter identities and personal SOS locations.'
              : 'Responder view shows all reported incidents and privacy permissions.'}
          </p>

          <div className="mt-4 divide-y divide-slate-800/80">
            {state.incidents
              .filter((inc) => viewMode === 'responder' || !inc.isSOS)
              .slice(0, 7)
              .map((inc) => (
                <div key={inc.id} className="py-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-tabular font-semibold text-violet-300">
                      {inc.id} · {inc.category}
                    </span>
                    <span
                      className={`font-semibold ${
                        inc.priority === 'Critical'
                          ? 'text-red-400'
                          : inc.priority === 'High'
                            ? 'text-orange-400'
                            : 'text-amber-300'
                      }`}
                    >
                      {inc.priority}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-100">{inc.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {inc.location.addressLabel} · {inc.status} · {formatTimeAgo(inc.createdAt)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {inc.anonymous
                      ? 'Anonymous Reporter (Protected)'
                      : viewMode === 'responder'
                        ? `Reporter: ${inc.reporterName ?? 'Citizen'}`
                        : 'Identity Protected in Public View'}
                  </p>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
