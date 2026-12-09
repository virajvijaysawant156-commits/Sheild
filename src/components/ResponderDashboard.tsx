import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  MapPin,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { useShield } from '../context/ShieldContext';
import { IncidentPriority, IncidentStatus } from '../types/shield';
import { formatCoordinates, formatTimeAgo, formatTimestamp } from '../utils/geo';

export const ResponderDashboard: React.FC = () => {
  const {
    state,
    selectedIncidentId,
    setSelectedIncidentId,
    acknowledgeIncident,
    updateIncidentPriority,
    updateIncidentStatus,
    assignTeamToIncident,
    openIncidentOnMap,
    setActiveTab,
  } = useShield();

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ACTIVE');
  const [selectedTeamToAssign, setSelectedTeamToAssign] = useState<string>('');
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const unacknowledgedCritical = useMemo(
    () =>
      state.incidents.filter(
        (i) =>
          i.priority === 'Critical' &&
          (i.status === 'SOS Alert Generated' || i.status === 'Alert Received')
      ),
    [state.incidents]
  );

  const filteredIncidents = useMemo(() => {
    return state.incidents.filter((inc) => {
      if (statusFilter === 'ACTIVE' && inc.status === 'Assistance Completed') return false;
      if (statusFilter === 'COMPLETED' && inc.status !== 'Assistance Completed') return false;
      if (priorityFilter !== 'ALL' && inc.priority !== priorityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          inc.id.toLowerCase().includes(q) ||
          inc.title.toLowerCase().includes(q) ||
          inc.category.toLowerCase().includes(q) ||
          inc.location.addressLabel.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [state.incidents, statusFilter, priorityFilter, search]);

  const activeIncident =
    state.incidents.find((i) => i.id === selectedIncidentId) ??
    filteredIncidents[0] ??
    state.incidents[0];

  const assignedTeam = activeIncident?.assignedTeamId
    ? state.teams.find((t) => t.id === activeIncident.assignedTeamId)
    : null;

  const suitableAvailableTeams = useMemo(() => {
    if (!activeIncident) return [];
    return state.teams.filter(
      (t) =>
        t.type === activeIncident.requiredResourceType &&
        t.status === 'Available' &&
        t.assignedIncidentId === null
    );
  }, [state.teams, activeIncident]);

  const suitableDeployedTeams = useMemo(() => {
    if (!activeIncident) return [];
    return state.teams.filter(
      (t) => t.type === activeIncident.requiredResourceType && t.status === 'Deployed'
    );
  }, [state.teams, activeIncident]);

  const hasResourceShortage =
    activeIncident &&
    activeIncident.status !== 'Assistance Completed' &&
    !activeIncident.assignedTeamId &&
    suitableAvailableTeams.length === 0;

  const handleAssign = () => {
    if (!activeIncident || !selectedTeamToAssign) return;
    const res = assignTeamToIncident(selectedTeamToAssign, activeIncident.id);
    if (res.ok) {
      setActionFeedback({
        type: 'success',
        text: `Assigned ${selectedTeamToAssign} to ${activeIncident.id}. Citizen Tracking updated automatically.`,
      });
      setSelectedTeamToAssign('');
    } else {
      setActionFeedback({
        type: 'error',
        text: res.error || 'Could not assign team.',
      });
    }
  };

  const activeCount = state.incidents.filter((i) => i.status !== 'Assistance Completed').length;
  const sosActiveCount = state.incidents.filter(
    (i) => i.isSOS && i.status !== 'Assistance Completed'
  ).length;
  const availableTeamsCount = state.teams.filter((t) => t.status === 'Available').length;
  const shortageCount = state.incidents.filter(
    (i) => i.shortageWarning && i.status !== 'Assistance Completed'
  ).length;

  return (
    <div className="space-y-6">
      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-4">
          <p className="text-xs text-slate-400">Active SOS Alerts</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-red-400">
            {sosActiveCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {unacknowledgedCritical.length} unacknowledged Critical
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-4">
          <p className="text-xs text-slate-400">Open Safety Incidents</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-slate-100">{activeCount}</p>
          <p className="mt-1 text-xs text-slate-500">
            {state.incidents.length} total logged
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-4">
          <p className="text-xs text-slate-400">Available Response Teams</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-emerald-400">
            {availableTeamsCount} / {state.teams.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across 5 women safety roles</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-4">
          <p className="text-xs text-slate-400">Resource Shortages</p>
          <p
            className={`font-mono-tabular mt-1 text-2xl font-bold ${
              shortageCount > 0 ? 'text-amber-400' : 'text-slate-200'
            }`}
          >
            {shortageCount}
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('reallocation')}
            className="mt-1 text-xs font-semibold text-violet-300 hover:text-violet-200"
          >
            Open Reallocation Console
          </button>
        </div>
      </div>

      {/* Unacknowledged Critical SOS Banner */}
      {unacknowledgedCritical.length > 0 && (
        <div className="rounded-2xl border border-red-500/50 bg-red-950/35 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
              <div>
                <p className="text-sm font-bold text-red-200">
                  {unacknowledgedCritical.length} Unacknowledged Critical SOS Alert(s) Requiring
                  Immediate Review
                </p>
                <p className="mt-0.5 text-xs text-red-200/80">
                  {unacknowledgedCritical.map((i) => `${i.id} (${i.location.addressLabel})`).join(' · ')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedIncidentId(unacknowledgedCritical[0].id);
                acknowledgeIncident(unacknowledgedCritical[0].id);
              }}
              className="min-h-[40px] rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
            >
              Acknowledge {unacknowledgedCritical[0].id}
            </button>
          </div>
        </div>
      )}

      {/* Split Workspace: Alert Queue (Left) + Incident Detail & Coordination (Right) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Queue */}
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-5 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-100">Emergency Queue</h2>
              <span className="font-mono-tabular text-xs text-slate-400">
                {filteredIncidents.length} shown
              </span>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, location, category..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="flex rounded-lg border border-slate-800 bg-slate-950/60 p-0.5 text-xs">
                {(['ACTIVE', 'ALL', 'COMPLETED'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                      statusFilter === tab
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab === 'ACTIVE' ? 'Active' : tab === 'ALL' ? 'All' : 'Completed'}
                  </button>
                ))}
              </div>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                aria-label="Filter by priority"
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200"
              >
                <option value="ALL">All Priorities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div className="mt-4 max-h-[580px] space-y-2 overflow-y-auto pr-1">
            {filteredIncidents.map((inc) => {
              const isSelected = activeIncident?.id === inc.id;
              const isUnack =
                inc.priority === 'Critical' &&
                (inc.status === 'SOS Alert Generated' || inc.status === 'Alert Received');
              return (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => {
                    setSelectedIncidentId(inc.id);
                    setActionFeedback(null);
                  }}
                  className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                    isSelected
                      ? 'border-violet-500 bg-violet-950/35'
                      : isUnack
                        ? 'border-red-500/50 bg-red-950/20 hover:bg-red-950/30'
                        : 'border-slate-800 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-tabular font-semibold text-slate-200">
                      {inc.id}
                      {inc.isSOS ? ' · SOS' : ''}
                    </span>
                    <span
                      className={`font-bold ${
                        inc.priority === 'Critical'
                          ? 'text-red-400'
                          : inc.priority === 'High'
                            ? 'text-orange-400'
                            : inc.priority === 'Medium'
                              ? 'text-amber-300'
                              : 'text-slate-400'
                      }`}
                    >
                      {inc.priority}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm font-semibold text-slate-100">
                    {inc.title}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <span>{inc.status}</span>
                    <span className="font-mono-tabular">{formatTimeAgo(inc.createdAt)}</span>
                  </div>
                  {inc.shortageWarning && inc.status !== 'Assistance Completed' && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-amber-400">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Resource Shortage Warning
                    </p>
                  )}
                </button>
              );
            })}
            {filteredIncidents.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-400">
                No incidents match your current search or filter.
              </p>
            )}
          </div>
        </div>

        {/* Incident Inspector & Coordination */}
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6 lg:col-span-7">
          {activeIncident ? (
            <div className="space-y-5">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-tabular font-bold text-violet-300">
                      {activeIncident.id}
                    </span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-300">{activeIncident.category}</span>
                    <span className="text-slate-500">·</span>
                    <span className="font-mono-tabular text-slate-400">
                      {formatTimestamp(activeIncident.createdAt)}
                    </span>
                  </div>
                  <h2 className="mt-1 text-xl font-bold text-slate-50">{activeIncident.title}</h2>
                </div>

                <button
                  type="button"
                  onClick={() => openIncidentOnMap(activeIncident)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-800"
                >
                  <MapPin className="h-4 w-4 text-violet-400" />
                  View on Map
                </button>
              </div>

              {actionFeedback && (
                <div
                  className={`rounded-xl border p-3 text-xs ${
                    actionFeedback.type === 'success'
                      ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                      : 'border-red-500/40 bg-red-950/30 text-red-200'
                  }`}
                >
                  {actionFeedback.text}
                </div>
              )}

              {/* Shortage Alert */}
              {activeIncident.shortageWarning && activeIncident.status !== 'Assistance Completed' && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                      <div>
                        <p className="text-sm font-bold text-amber-200">
                          Resource Shortage Warning
                        </p>
                        <p className="mt-0.5 text-xs text-amber-100/80">
                          {activeIncident.shortageNote ||
                            `No ${activeIncident.requiredResourceType} is currently Available.`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('reallocation')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" />
                      Reallocate Team
                    </button>
                  </div>
                </div>
              )}

              <p className="text-sm leading-relaxed text-slate-300">
                {activeIncident.description}
              </p>

              {/* Metadata Grid */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 text-xs">
                  <p className="text-slate-400">Shared Location &amp; Accuracy</p>
                  <p className="mt-1 font-semibold text-slate-100">
                    {activeIncident.location.addressLabel}
                  </p>
                  <p className="font-mono-tabular mt-1 text-slate-300">
                    {formatCoordinates(activeIncident.location.lat, activeIncident.location.lng)} ·{' '}
                    <span className="text-sky-300">{activeIncident.location.source}</span>
                    {activeIncident.location.accuracyMeters !== null
                      ? ` · ±${activeIncident.location.accuracyMeters}m`
                      : ''}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 text-xs">
                  <p className="text-slate-400">Reporter Information (Privacy Controlled)</p>
                  {activeIncident.anonymous ? (
                    <p className="mt-1 font-semibold text-violet-300">
                      Anonymous Reporter (Identity Protected)
                    </p>
                  ) : (
                    <>
                      <p className="mt-1 font-semibold text-slate-100">
                        {activeIncident.reporterName || 'Identified Citizen'}
                      </p>
                      <p className="font-mono-tabular mt-1 text-slate-300">
                        {activeIncident.reporterPhone || 'No phone provided'}
                      </p>
                    </>
                  )}
                  <p className="mt-1 text-slate-500">
                    Required Resource: {activeIncident.requiredResourceType}
                  </p>
                </div>
              </div>

              {/* Priority & Status Controls */}
              <div className="grid gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Incident Priority
                  </label>
                  <select
                    value={activeIncident.priority}
                    onChange={(e) =>
                      updateIncidentPriority(
                        activeIncident.id,
                        e.target.value as IncidentPriority
                      )
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-100"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Response Status (Syncs with Citizen Tracking)
                  </label>
                  <select
                    value={activeIncident.status}
                    onChange={(e) =>
                      updateIncidentStatus(activeIncident.id, e.target.value as IncidentStatus)
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-100"
                  >
                    <option value="SOS Alert Generated">1. SOS Alert Generated</option>
                    <option value="Alert Received">2. Alert Received</option>
                    <option value="Responder Acknowledged">3. Responder Acknowledged</option>
                    <option value="Team Assigned">4. Response Team Assigned</option>
                    <option value="Assistance in Progress">5. Assistance in Progress</option>
                    <option value="Assistance Completed">6. Assistance Completed</option>
                  </select>
                </div>
              </div>

              {/* Team Assignment Section */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-violet-400" />
                    <h3 className="text-sm font-semibold text-slate-100">
                      Response Team Coordination
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400">
                    Needs: {activeIncident.requiredResourceType}
                  </span>
                </div>

                {assignedTeam ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs">
                    <div>
                      <p className="font-semibold text-emerald-200">
                        Assigned: {assignedTeam.name} ({assignedTeam.callSign})
                      </p>
                      <p className="mt-0.5 text-slate-300">
                        {assignedTeam.type} · {assignedTeam.personnelCount} personnel ·{' '}
                        {assignedTeam.location.areaLabel}
                      </p>
                    </div>
                    <span className="font-semibold text-emerald-400">{assignedTeam.status}</span>
                  </div>
                ) : activeIncident.status === 'Assistance Completed' ? (
                  <p className="mt-2 text-xs text-emerald-300">
                    Incident completed; assigned resources have been released.
                  </p>
                ) : suitableAvailableTeams.length > 0 ? (
                  <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                    <select
                      value={selectedTeamToAssign}
                      onChange={(e) => setSelectedTeamToAssign(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-slate-100"
                    >
                      <option value="">
                        Select available {activeIncident.requiredResourceType}...
                      </option>
                      {suitableAvailableTeams.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.callSign} · {team.name} ({team.location.areaLabel})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedTeamToAssign}
                      onClick={handleAssign}
                      className="min-h-[42px] rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
                    >
                      Assign Response Team
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2.5 rounded-lg border border-amber-500/40 bg-amber-950/25 p-3.5 text-xs">
                    <p className="font-semibold text-amber-200">
                      All {activeIncident.requiredResourceType} units ({suitableDeployedTeams.length}
                      ) are currently deployed or unavailable.
                    </p>
                    <p className="text-slate-300">
                      Double assignment is blocked. Use Emergency Reallocation to transfer a unit
                      from a lower-priority incident with explicit consequence review.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('reallocation')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 font-bold text-slate-950 hover:bg-amber-400"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" />
                      Go to Emergency Reallocation
                    </button>
                  </div>
                )}

                {hasResourceShortage && !activeIncident.shortageWarning && (
                  <p className="mt-2 text-xs text-amber-300">
                    Tip: Reallocate a deployed {activeIncident.requiredResourceType} from a
                    lower-priority incident.
                  </p>
                )}
              </div>

              {/* Quick Responder Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                <div className="flex flex-wrap gap-2.5">
                  {(activeIncident.status === 'SOS Alert Generated' ||
                    activeIncident.status === 'Alert Received') && (
                    <button
                      type="button"
                      onClick={() => acknowledgeIncident(activeIncident.id)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      <UserCheck className="h-4 w-4" />
                      Acknowledge Alert
                    </button>
                  )}

                  {activeIncident.status === 'Team Assigned' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateIncidentStatus(activeIncident.id, 'Assistance in Progress')
                      }
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      Mark Assistance in Progress
                    </button>
                  )}
                </div>

                {activeIncident.status !== 'Assistance Completed' && (
                  <button
                    type="button"
                    onClick={() => updateIncidentStatus(activeIncident.id, 'Assistance Completed')}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Mark Assistance Completed
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-slate-400">
              Select an incident from the queue to inspect and coordinate response.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
