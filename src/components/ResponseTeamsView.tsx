import React, { useMemo, useState } from 'react';
import { Lock, Search, ShieldCheck, Unlock, Users } from 'lucide-react';
import { useShield } from '../context/ShieldContext';
import { ResourceStatus, ResourceType } from '../types/shield';
import { formatTimeAgo } from '../utils/geo';

const RESOURCE_TYPES: ('ALL' | ResourceType)[] = [
  'ALL',
  'Women Safety Response Team',
  'Police Response Team',
  'Emergency Medical Team',
  'Ambulance',
  'Support and Assistance Team',
];

export const ResponseTeamsView: React.FC = () => {
  const { state, assignTeamToIncident, releaseTeam, updateTeamStatus, setActiveTab } =
    useShield();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | ResourceType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ResourceStatus>('ALL');
  const [assignTargetByTeam, setAssignTargetByTeam] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const openIncidents = useMemo(
    () => state.incidents.filter((i) => i.status !== 'Assistance Completed'),
    [state.incidents]
  );

  const filteredTeams = useMemo(() => {
    return state.teams.filter((t) => {
      if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          t.name.toLowerCase().includes(q) ||
          t.callSign.toLowerCase().includes(q) ||
          t.type.toLowerCase().includes(q) ||
          t.location.areaLabel.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [state.teams, typeFilter, statusFilter, search]);

  const handleAssign = (teamId: string) => {
    const incidentId = assignTargetByTeam[teamId];
    if (!incidentId) {
      setFeedback({ type: 'err', text: 'Select a matching open incident first.' });
      return;
    }
    const res = assignTeamToIncident(teamId, incidentId);
    if (res.ok) {
      setFeedback({ type: 'ok', text: `Assigned ${teamId} to ${incidentId}.` });
    } else {
      setFeedback({ type: 'err', text: res.error || 'Assignment failed.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#10162B] p-6">
        <div>
          <p className="text-xs font-medium text-violet-300">
            15 Women Safety Response Resources · Double Assignment Prevented
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-50">Response Team Management</h1>
          <p className="mt-1 text-xs text-slate-400">
            Assign available suitable teams, release completed units, or update operational
            availability.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('reallocation')}
          className="min-h-[42px] rounded-xl border border-amber-500/40 bg-amber-950/30 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-900/40"
        >
          Open Emergency Reallocation
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border p-3.5 text-xs ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
              : 'border-red-500/40 bg-red-950/30 text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-[#10162B] p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search team name, call sign, or sector..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'ALL' | ResourceType)}
          aria-label="Filter by resource category"
          className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
        >
          {RESOURCE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t === 'ALL' ? 'All Resource Types (15)' : t}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ResourceStatus)}
          aria-label="Filter by status"
          className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
        >
          <option value="ALL">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Deployed">Deployed</option>
          <option value="Unavailable">Unavailable</option>
          <option value="Maintenance">Maintenance</option>
        </select>
      </div>

      {/* Team Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredTeams.map((team) => {
          const assignedInc = team.assignedIncidentId
            ? state.incidents.find((i) => i.id === team.assignedIncidentId)
            : null;
          const suitableUnassigned = openIncidents.filter(
            (i) => i.requiredResourceType === team.type && !i.assignedTeamId
          );

          return (
            <div
              key={team.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#10162B] p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-tabular text-xs font-semibold text-violet-300">
                      {team.callSign}
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-slate-100">{team.name}</h2>
                    <p className="mt-0.5 text-xs text-slate-400">{team.type}</p>
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      team.status === 'Available'
                        ? 'text-emerald-400'
                        : team.status === 'Deployed'
                          ? 'text-violet-300'
                          : team.status === 'Maintenance'
                            ? 'text-amber-400'
                            : 'text-slate-400'
                    }`}
                  >
                    {team.status}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-slate-800/80 pt-3 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Simulated Location</span>
                    <span>{team.location.areaLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Personnel</span>
                    <span className="font-mono-tabular">{team.personnelCount} members</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Updated</span>
                    <span className="font-mono-tabular">{formatTimeAgo(team.lastUpdated)}</span>
                  </div>
                </div>

                {/* Current Assignment */}
                {assignedInc ? (
                  <div className="mt-3 rounded-xl border border-violet-500/30 bg-violet-950/25 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular font-semibold text-violet-200">
                        Assigned: {assignedInc.id}
                      </span>
                      <span className="font-semibold text-slate-200">{assignedInc.priority}</span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-slate-300">{assignedInc.title}</p>
                  </div>
                ) : (
                  <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/40 p-3 text-xs text-slate-400">
                    No active incident assignment
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="mt-4 space-y-2.5 border-t border-slate-800/80 pt-4">
                {team.status === 'Available' && !team.assignedIncidentId ? (
                  <div className="space-y-2">
                    <select
                      value={assignTargetByTeam[team.id] || ''}
                      onChange={(e) =>
                        setAssignTargetByTeam((prev) => ({
                          ...prev,
                          [team.id]: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
                    >
                      <option value="">
                        {suitableUnassigned.length > 0
                          ? 'Select matching unassigned incident...'
                          : `No unassigned ${team.type} incidents`}
                      </option>
                      {suitableUnassigned.map((inc) => (
                        <option key={inc.id} value={inc.id}>
                          {inc.id} ({inc.priority}) · {inc.title.slice(0, 32)}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!assignTargetByTeam[team.id]}
                      onClick={() => handleAssign(team.id)}
                      className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-45"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Assign to Incident
                    </button>
                  </div>
                ) : team.status === 'Deployed' ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Lock className="h-3.5 w-3.5 text-violet-400" />
                      <span>Locked from double assignment while deployed</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        releaseTeam(team.id);
                        setFeedback({
                          type: 'ok',
                          text: `Released ${team.callSign} back to Available.`,
                        });
                      }}
                      className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      Release Resource
                    </button>
                  </div>
                ) : null}

                {/* Availability Status Updater */}
                {team.status !== 'Deployed' && (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">Set Status:</span>
                    <div className="flex gap-1">
                      {(['Available', 'Unavailable', 'Maintenance'] as ResourceStatus[]).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              const res = updateTeamStatus(team.id, st);
                              if (!res.ok && res.error) {
                                setFeedback({ type: 'err', text: res.error });
                              } else {
                                setFeedback({
                                  type: 'ok',
                                  text: `${team.callSign} status set to ${st}.`,
                                });
                              }
                            }}
                            className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                              team.status === st
                                ? 'bg-slate-700 text-white'
                                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {st}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredTeams.length === 0 && (
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-8 text-center text-xs text-slate-400">
          <Users className="mx-auto mb-2 h-8 w-8 text-slate-600" />
          No response teams match your current filters.
        </div>
      )}
    </div>
  );
};
