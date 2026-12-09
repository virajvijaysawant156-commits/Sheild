import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  CheckCircle2,
  History,
  ShieldAlert,
} from 'lucide-react';
import { useShield } from '../context/ShieldContext';
import { IncidentPriority } from '../types/shield';
import { formatTimeAgo } from '../utils/geo';

const PRIORITY_RANK: Record<IncidentPriority, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export const EmergencyReallocationView: React.FC = () => {
  const { state, reallocateTeam, triggerSOS, openIncidentInResponder } = useShield();

  // Critical / High unassigned incidents needing a team where no suitable team is Available
  const shortageIncidents = useMemo(() => {
    return state.incidents.filter((inc) => {
      if (inc.status === 'Assistance Completed') return false;
      if (inc.assignedTeamId) return false;
      const availableSuitable = state.teams.filter(
        (t) =>
          t.type === inc.requiredResourceType &&
          t.status === 'Available' &&
          t.assignedIncidentId === null
      );
      return availableSuitable.length === 0 || inc.shortageWarning;
    });
  }, [state.incidents, state.teams]);

  const [selectedTargetId, setSelectedTargetId] = useState<string>(
    () => shortageIncidents[0]?.id ?? 'INC-2026-0101'
  );
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [reason, setReason] = useState(
    'Critical women safety SOS requires immediate dispatch; transferring unit from lower-priority patrol.'
  );
  const [confirmedConsequences, setConfirmedConsequences] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const targetIncident =
    state.incidents.find((i) => i.id === selectedTargetId) ?? shortageIncidents[0];

  // Eligible deployed teams of the required type currently assigned to another active incident
  const eligibleDeployedTeams = useMemo(() => {
    if (!targetIncident) return [];
    return state.teams
      .filter(
        (t) =>
          t.type === targetIncident.requiredResourceType &&
          t.status === 'Deployed' &&
          t.assignedIncidentId &&
          t.assignedIncidentId !== targetIncident.id
      )
      .map((team) => {
        const sourceIncident = state.incidents.find((i) => i.id === team.assignedIncidentId);
        const isLowerPriority = sourceIncident
          ? PRIORITY_RANK[sourceIncident.priority] < PRIORITY_RANK[targetIncident.priority]
          : false;
        return { team, sourceIncident, isLowerPriority };
      })
      .sort((a, b) => Number(b.isLowerPriority) - Number(a.isLowerPriority));
  }, [state.teams, state.incidents, targetIncident]);

  const chosenEntry = eligibleDeployedTeams.find((e) => e.team.id === selectedTeamId);

  const handleConfirmReallocation = () => {
    if (!targetIncident || !chosenEntry || !chosenEntry.sourceIncident) return;
    if (!confirmedConsequences) {
      setResultMsg({
        type: 'err',
        text: 'You must explicitly read and confirm the reallocation consequences before transferring the unit.',
      });
      return;
    }

    const consequenceSummary = `${chosenEntry.sourceIncident.id} (${chosenEntry.sourceIncident.priority}) will lose ${chosenEntry.team.callSign} and receive a Resource Shortage Warning until another unit becomes available.`;

    const res = reallocateTeam({
      teamId: chosenEntry.team.id,
      sourceIncidentId: chosenEntry.sourceIncident.id,
      targetIncidentId: targetIncident.id,
      reason,
      consequenceAcknowledged: consequenceSummary,
    });

    if (res.ok) {
      setResultMsg({
        type: 'ok',
        text: `Successfully reallocated ${chosenEntry.team.name} (${chosenEntry.team.callSign}) from ${chosenEntry.sourceIncident.id} to ${targetIncident.id}. Both incidents and shortage warnings updated.`,
      });
      setSelectedTeamId('');
      setConfirmedConsequences(false);
    } else {
      setResultMsg({ type: 'err', text: res.error || 'Reallocation failed.' });
    }
  };

  const handleCreateDemoShortage = () => {
    const created = triggerSOS({
      location: {
        lat: 12.9765,
        lng: 77.5931,
        accuracyMeters: 20,
        source: 'Simulated',
        addressLabel: 'Demo B: Central Bus Bay North (Simulated)',
        updatedAt: new Date().toISOString(),
      },
      category: 'SOS Emergency',
      requiredResourceType: 'Police Response Team',
      title: 'Critical Women Safety SOS Requiring Police Dispatch',
      description:
        'Hackathon Demo B scenario: Critical SOS requiring Police Response Team while all Police Response Teams are currently deployed.',
      anonymous: false,
      reporterName: 'Demo B Citizen (Simulated)',
      reporterPhone: '+91 98000-99100',
      shareLocationContinuously: false,
    });
    setSelectedTargetId(created.id);
    setResultMsg({
      type: 'ok',
      text: `Created Critical incident ${created.id} requiring Police Response Team.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-500/30 bg-[#10162B] p-6">
        <div>
          <p className="text-xs font-medium text-amber-300">
            Phase 2 Mandatory Protocol · Explicit Consequence Verification
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-50">
            Resource Shortage &amp; Emergency Reallocation
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-slate-300">
            When a Critical women safety incident has no available suitable team, responders can
            transfer a deployed unit from a lower-priority incident with explicit confirmation and
            shortage tracking.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateDemoShortage}
          className="min-h-[42px] rounded-xl border border-red-500/40 bg-red-950/35 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-900/40"
        >
          + Simulate Critical Police SOS
        </button>
      </div>

      {resultMsg && (
        <div
          className={`rounded-xl border p-4 text-xs ${
            resultMsg.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
              : 'border-red-500/40 bg-red-950/30 text-red-200'
          }`}
        >
          {resultMsg.text}
        </div>
      )}

      {/* Main Guided Reallocation Workflow */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Step 1: Incidents with Resource Shortage */}
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#10162B] p-5 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-100">
            1. Incidents Experiencing Shortage ({shortageIncidents.length})
          </h2>
          <p className="text-xs text-slate-400">
            Select a Critical/High incident that needs a team transferred from an existing
            deployment.
          </p>

          <div className="space-y-2.5">
            {shortageIncidents.map((inc) => {
              const isSelected = targetIncident?.id === inc.id;
              return (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => {
                    setSelectedTargetId(inc.id);
                    setSelectedTeamId('');
                    setConfirmedConsequences(false);
                  }}
                  className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                    isSelected
                      ? 'border-red-500 bg-red-950/30'
                      : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-tabular font-bold text-red-300">{inc.id}</span>
                    <span className="font-bold text-red-400">{inc.priority} Priority</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-100">{inc.title}</p>
                  <p className="mt-1 text-xs text-amber-300">
                    Requires: {inc.requiredResourceType} (0 Available)
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {inc.location.addressLabel} · {formatTimeAgo(inc.createdAt)}
                  </p>
                </button>
              );
            })}

            {shortageIncidents.length === 0 && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 text-xs text-emerald-200">
                <p className="font-semibold">No Unassigned Resource Shortages Right Now</p>
                <p className="mt-1 text-slate-300">
                  All active incidents either have an assigned team or an Available suitable team.
                  Click &quot;+ Simulate Critical Police SOS&quot; above to test Phase 2
                  reallocation again.
                </p>
              </div>
            )}
          </div>

          {/* Active Incidents Currently Suffering Post-Reallocation Shortage */}
          {state.incidents.some(
            (i) => i.shortageWarning && i.id !== targetIncident?.id && i.status !== 'Assistance Completed'
          ) && (
            <div className="border-t border-slate-800 pt-4">
              <h3 className="text-xs font-semibold text-amber-300">
                Incidents Carrying Post-Reallocation Shortage Warnings
              </h3>
              <div className="mt-2 space-y-2">
                {state.incidents
                  .filter(
                    (i) =>
                      i.shortageWarning &&
                      i.id !== targetIncident?.id &&
                      i.status !== 'Assistance Completed'
                  )
                  .map((inc) => (
                    <div
                      key={inc.id}
                      className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tabular font-semibold text-amber-200">
                          {inc.id} ({inc.priority})
                        </span>
                        <button
                          type="button"
                          onClick={() => openIncidentInResponder(inc.id)}
                          className="font-semibold text-violet-300 hover:underline"
                        >
                          Inspect
                        </button>
                      </div>
                      <p className="mt-1 text-slate-300">{inc.shortageNote}</p>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Step 2 & 3: Select Eligible Team + Confirm Consequence */}
        <div className="space-y-5 rounded-2xl border border-slate-800 bg-[#10162B] p-6 lg:col-span-7">
          {targetIncident ? (
            <>
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  2. Select Eligible Deployed {targetIncident.requiredResourceType}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Lower-priority deployments are prioritized at the top. A team can never serve two
                  active incidents simultaneously.
                </p>

                <div className="mt-3 space-y-2.5">
                  {eligibleDeployedTeams.map(({ team, sourceIncident, isLowerPriority }) => {
                    const isChosen = selectedTeamId === team.id;
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => {
                          setSelectedTeamId(team.id);
                          setConfirmedConsequences(false);
                        }}
                        className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                          isChosen
                            ? 'border-violet-500 bg-violet-950/35'
                            : isLowerPriority
                              ? 'border-emerald-500/40 bg-emerald-950/15 hover:bg-emerald-950/25'
                              : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-100">
                            {team.callSign} · {team.name}
                          </span>
                          <span
                            className={`font-semibold ${
                              isLowerPriority ? 'text-emerald-400' : 'text-amber-300'
                            }`}
                          >
                            {isLowerPriority
                              ? `Eligible (Assigned to ${sourceIncident?.priority} Priority)`
                              : `Assigned to ${sourceIncident?.priority} Priority`}
                          </span>
                        </div>
                        {sourceIncident && (
                          <p className="mt-1 text-xs text-slate-300">
                            Current Assignment: <span className="font-mono-tabular">{sourceIncident.id}</span> ·{' '}
                            {sourceIncident.title}
                          </p>
                        )}
                      </button>
                    );
                  })}

                  {eligibleDeployedTeams.length === 0 && (
                    <p className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 text-xs text-slate-400">
                      No deployed {targetIncident.requiredResourceType} units are available for
                      reallocation.
                    </p>
                  )}
                </div>
              </div>

              {/* Step 3: Side-by-Side Consequence Review */}
              {chosenEntry && chosenEntry.sourceIncident && (
                <div className="space-y-4 border-t border-slate-800 pt-5">
                  <h3 className="text-base font-semibold text-slate-100">
                    3. Review Source &amp; Destination Consequences
                  </h3>

                  <div className="grid items-stretch gap-3 sm:grid-cols-11">
                    <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 p-3.5 text-xs sm:col-span-5">
                      <p className="font-semibold text-amber-300">
                        Source Incident (Loses Team)
                      </p>
                      <p className="font-mono-tabular mt-1 font-bold text-slate-100">
                        {chosenEntry.sourceIncident.id} · {chosenEntry.sourceIncident.priority}
                      </p>
                      <p className="mt-1 text-slate-300">{chosenEntry.sourceIncident.title}</p>
                      <p className="mt-2 font-medium text-amber-200">
                        Will become unassigned and display a Resource Shortage Warning.
                      </p>
                    </div>

                    <div className="flex items-center justify-center sm:col-span-1">
                      <ArrowRight className="h-5 w-5 text-violet-400" />
                    </div>

                    <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-3.5 text-xs sm:col-span-5">
                      <p className="font-semibold text-emerald-300">
                        Destination Incident (Gains Team)
                      </p>
                      <p className="font-mono-tabular mt-1 font-bold text-slate-100">
                        {targetIncident.id} · {targetIncident.priority}
                      </p>
                      <p className="mt-1 text-slate-300">{targetIncident.title}</p>
                      <p className="mt-2 font-medium text-emerald-200">
                        {chosenEntry.team.callSign} will be immediately dispatched here.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-red-500/40 bg-red-950/25 p-4 text-xs text-red-100">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                      <div>
                        <p className="font-bold text-red-200">Mandatory Consequence Warning</p>
                        <p className="mt-1 leading-relaxed text-red-100/90">
                          Reallocating <strong>{chosenEntry.team.name}</strong> removes active
                          coverage from <strong>{chosenEntry.sourceIncident.id}</strong> (
                          {chosenEntry.sourceIncident.location.addressLabel}). That incident will be
                          flagged with a Shortage Warning until another unit is assigned or
                          released.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Justification / Reallocation Reason
                    </label>
                    <input
                      type="text"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-slate-100"
                    />
                  </div>

                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-700 bg-slate-900/70 p-3.5 text-xs text-slate-100">
                    <input
                      type="checkbox"
                      checked={confirmedConsequences}
                      onChange={(e) => setConfirmedConsequences(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-amber-500"
                    />
                    <span>
                      I understand the consequences of removing{' '}
                      <strong>{chosenEntry.team.callSign}</strong> from{' '}
                      <strong>{chosenEntry.sourceIncident.id}</strong> and confirm this emergency
                      reallocation.
                    </span>
                  </label>

                  <button
                    type="button"
                    disabled={!confirmedConsequences}
                    onClick={handleConfirmReallocation}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ArrowRightLeft className="h-4 w-4" />
                    Confirm Emergency Reallocation
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center text-xs text-slate-400">
              <ShieldAlert className="mb-3 h-10 w-10 text-emerald-400" />
              <p className="text-sm font-semibold text-slate-200">
                Select an incident on the left or simulate a Critical shortage to practice
                reallocation.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Reallocation History */}
      <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-violet-400" />
          <h2 className="text-base font-semibold text-slate-100">
            Emergency Reallocation Audit History ({state.reallocations.length})
          </h2>
        </div>

        <div className="mt-4 divide-y divide-slate-800/80">
          {state.reallocations.map((rec) => (
            <div key={rec.id} className="py-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-100">
                  <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5 text-emerald-400" />
                  {rec.teamName} transferred from{' '}
                  <span className="font-mono-tabular text-amber-300">{rec.sourceIncidentId}</span>{' '}
                  ({rec.sourcePriority}) to{' '}
                  <span className="font-mono-tabular text-red-300">{rec.targetIncidentId}</span> (
                  {rec.targetPriority})
                </span>
                <span className="font-mono-tabular text-slate-400">
                  {formatTimeAgo(rec.performedAt)}
                </span>
              </div>
              <p className="mt-1 text-slate-400">Reason: {rec.reason}</p>
              <p className="mt-0.5 text-amber-200/80">
                Consequence logged: {rec.consequenceAcknowledged}
              </p>
            </div>
          ))}
          {state.reallocations.length === 0 && (
            <p className="py-4 text-xs text-slate-400">
              No reallocations performed in this session yet. Confirm a reallocation above to record
              full source/destination audit history.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
