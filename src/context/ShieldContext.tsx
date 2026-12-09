import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createInitialShieldState } from '../data/sampleData';
import {
  ActivityLogEntry,
  ContactNotification,
  GeoLocation,
  Incident,
  IncidentCategory,
  IncidentPriority,
  IncidentStatus,
  NavTab,
  ReallocationRecord,
  ResourceStatus,
  ResourceType,
  ResponseTeam,
  ShieldState,
  TrustedContact,
  ViewMode,
} from '../types/shield';

const STORAGE_KEY = 'shield_women_safety_state_v1';

interface TriggerSOSInput {
  location: GeoLocation;
  title?: string;
  description?: string;
  category?: IncidentCategory;
  requiredResourceType?: ResourceType;
  anonymous?: boolean;
  reporterName?: string;
  reporterPhone?: string;
  shareLocationContinuously: boolean;
}

interface SubmitReportInput {
  category: IncidentCategory;
  priority: IncidentPriority;
  title: string;
  description: string;
  location: GeoLocation;
  anonymous: boolean;
  reporterName?: string;
  reporterPhone?: string;
  requiredResourceType: ResourceType;
  occurredAt?: string;
}

interface ReallocateInput {
  teamId: string;
  sourceIncidentId: string;
  targetIncidentId: string;
  reason: string;
  consequenceAcknowledged: string;
}

interface ShieldContextValue {
  state: ShieldState;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  selectedIncidentId: string | null;
  setSelectedIncidentId: (id: string | null) => void;
  sosModalOpen: boolean;
  setSosModalOpen: (open: boolean) => void;
  focusedMapCoord: { lat: number; lng: number; label?: string } | null;
  setFocusedMapCoord: (coord: { lat: number; lng: number; label?: string } | null) => void;

  // Citizen Actions
  triggerSOS: (input: TriggerSOSInput) => Incident;
  updateActiveLocation: (location: GeoLocation) => void;
  stopLocationSharing: () => void;
  submitIncidentReport: (input: SubmitReportInput) => Incident;
  setActiveCitizenIncidentId: (id: string | null) => void;

  // Trusted Contacts
  addTrustedContact: (contact: Omit<TrustedContact, 'id' | 'addedAt'>) => void;
  updateTrustedContact: (id: string, updates: Partial<Omit<TrustedContact, 'id' | 'addedAt'>>) => void;
  deleteTrustedContact: (id: string) => void;
  setPrimaryContact: (id: string) => void;

  // Responder Actions
  acknowledgeIncident: (incidentId: string) => void;
  updateIncidentPriority: (incidentId: string, priority: IncidentPriority) => void;
  updateIncidentStatus: (incidentId: string, status: IncidentStatus) => void;
  assignTeamToIncident: (teamId: string, incidentId: string) => { ok: boolean; error?: string };
  releaseTeam: (teamId: string) => void;
  updateTeamStatus: (teamId: string, status: ResourceStatus) => { ok: boolean; error?: string };
  reallocateTeam: (input: ReallocateInput) => { ok: boolean; error?: string };
  openIncidentInResponder: (incidentId: string) => void;
  openIncidentOnMap: (incident: Incident) => void;

  // Demo Utilities
  resetDemoData: () => void;
}

const ShieldContext = createContext<ShieldContextValue | undefined>(undefined);

function loadPersistedState(): ShieldState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialShieldState();
    const parsed = JSON.parse(raw) as ShieldState;
    if (!parsed || !Array.isArray(parsed.incidents) || !Array.isArray(parsed.teams)) {
      return createInitialShieldState();
    }
    return parsed;
  } catch {
    return createInitialShieldState();
  }
}

function generateId(prefix: string): string {
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${new Date().getFullYear()}-${randomPart}`;
}

export const ShieldProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ShieldState>(loadPersistedState);
  const [viewMode, setViewModeState] = useState<ViewMode>('citizen');
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>('INC-2026-0101');
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [focusedMapCoord, setFocusedMapCoord] = useState<{
    lat: number;
    lng: number;
    label?: string;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const setViewMode = useCallback((mode: ViewMode) => {
    setViewModeState(mode);
    if (mode === 'citizen') {
      setActiveTab((prev) =>
        prev === 'teams' || prev === 'reallocation' || prev === 'analytics' ? 'dashboard' : prev
      );
    } else {
      setActiveTab((prev) => (prev === 'contacts' || prev === 'sos' ? 'dashboard' : prev));
    }
  }, []);

  const triggerSOS = useCallback((input: TriggerSOSInput): Incident => {
    const now = new Date().toISOString();
    const newId = generateId('SOS');
    const requiredResourceType = input.requiredResourceType ?? 'Women Safety Response Team';

    let createdIncident!: Incident;

    setState((prev) => {
      const availableSuitable = prev.teams.filter(
        (t) => t.type === requiredResourceType && t.status === 'Available' && !t.assignedIncidentId
      );
      const hasShortage = availableSuitable.length === 0;

      createdIncident = {
        id: newId,
        isSOS: true,
        isUserSessionSOS: true,
        category: input.category ?? 'SOS Emergency',
        priority: 'Critical',
        status: 'Alert Received',
        title: input.title?.trim() || `Emergency SOS at ${input.location.addressLabel}`,
        description:
          input.description?.trim() ||
          'Immediate women safety SOS triggered from Citizen interface. Live emergency coordinates shared with simulated Response Centre.',
        location: { ...input.location, updatedAt: now },
        createdAt: now,
        updatedAt: now,
        anonymous: Boolean(input.anonymous),
        reporterName: input.anonymous ? undefined : input.reporterName?.trim() || 'Citizen User',
        reporterPhone: input.anonymous ? undefined : input.reporterPhone?.trim() || '+91 98450-00000',
        requiredResourceType,
        assignedTeamId: null,
        shortageWarning: hasShortage,
        shortageNote: hasShortage
          ? `All ${requiredResourceType} units are currently deployed. Use Emergency Reallocation to dispatch support.`
          : undefined,
        isSampleData: false,
      };

      const newNotifications: ContactNotification[] = prev.contacts.map((c, index) => ({
        id: `NTF-${Date.now()}-${index}`,
        incidentId: newId,
        contactId: c.id,
        contactName: c.name,
        contactPhone: c.phone,
        relationship: c.relationship,
        status: 'Simulated Alert Sent',
        sentAt: now,
        messagePreview: `[SIMULATED NOTIFICATION] S.H.I.E.L.D. Critical SOS (${newId}) triggered at ${input.location.addressLabel} (${input.location.lat.toFixed(4)}, ${input.location.lng.toFixed(4)} | Source: ${input.location.source}).`,
      }));

      const newLogs: ActivityLogEntry[] = [
        {
          id: `LOG-${Date.now()}-1`,
          timestamp: now,
          actor: 'Citizen',
          actionType: 'SOS_TRIGGERED',
          incidentId: newId,
          summary: `Critical SOS ${newId} triggered (${input.location.source}: ${input.location.lat.toFixed(4)}, ${input.location.lng.toFixed(4)}).`,
        },
        ...(newNotifications.length > 0
          ? [
              {
                id: `LOG-${Date.now()}-2`,
                timestamp: now,
                actor: 'System' as const,
                actionType: 'CONTACT_NOTIFIED' as const,
                incidentId: newId,
                summary: `Simulated emergency notifications queued for ${newNotifications.length} trusted contact(s).`,
              },
            ]
          : []),
        ...(hasShortage
          ? [
              {
                id: `LOG-${Date.now()}-3`,
                timestamp: now,
                actor: 'System' as const,
                actionType: 'SHORTAGE_DETECTED' as const,
                incidentId: newId,
                summary: `Resource shortage flagged for ${newId}: no Available ${requiredResourceType} units.`,
              },
            ]
          : []),
      ];

      return {
        ...prev,
        incidents: [createdIncident, ...prev.incidents],
        notifications: [...newNotifications, ...prev.notifications],
        activityLogs: [...newLogs, ...prev.activityLogs],
        activeCitizenIncidentId: newId,
        locationSharingActive: input.shareLocationContinuously,
        citizenLocation: { ...input.location, updatedAt: now },
      };
    });

    setSelectedIncidentId(newId);
    return createdIncident;
  }, []);

  const updateActiveLocation = useCallback((location: GeoLocation) => {
    const now = new Date().toISOString();
    const updatedLoc: GeoLocation = { ...location, updatedAt: now };

    setState((prev) => {
      const targetId = prev.activeCitizenIncidentId;
      const updatedIncidents = targetId
        ? prev.incidents.map((inc) =>
            inc.id === targetId
              ? { ...inc, location: updatedLoc, updatedAt: now }
              : inc
          )
        : prev.incidents;

      const logEntry: ActivityLogEntry = {
        id: `LOG-${Date.now()}`,
        timestamp: now,
        actor: 'Citizen',
        actionType: 'LOCATION_SHARED',
        incidentId: targetId ?? undefined,
        summary: `Updated shared location (${updatedLoc.source}: ${updatedLoc.lat.toFixed(4)}, ${updatedLoc.lng.toFixed(4)}, accuracy ${updatedLoc.accuracyMeters ?? 'manual'}m).`,
      };

      return {
        ...prev,
        incidents: updatedIncidents,
        citizenLocation: updatedLoc,
        locationSharingActive: true,
        activityLogs: [logEntry, ...prev.activityLogs],
      };
    });
  }, []);

  const stopLocationSharing = useCallback(() => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      locationSharingActive: false,
      activityLogs: [
        {
          id: `LOG-${Date.now()}`,
          timestamp: now,
          actor: 'Citizen',
          actionType: 'LOCATION_STOPPED',
          incidentId: prev.activeCitizenIncidentId ?? undefined,
          summary: 'Citizen stopped live location sharing.',
        },
        ...prev.activityLogs,
      ],
    }));
  }, []);

  const submitIncidentReport = useCallback((input: SubmitReportInput): Incident => {
    const now = new Date().toISOString();
    const newId = generateId('INC');
    let created!: Incident;

    setState((prev) => {
      const availableSuitable = prev.teams.filter(
        (t) =>
          t.type === input.requiredResourceType &&
          t.status === 'Available' &&
          !t.assignedIncidentId
      );
      const hasShortage =
        (input.priority === 'Critical' || input.priority === 'High') &&
        availableSuitable.length === 0;

      created = {
        id: newId,
        isSOS: input.priority === 'Critical',
        category: input.category,
        priority: input.priority,
        status: 'Alert Received',
        title: input.title.trim(),
        description: input.description.trim(),
        location: { ...input.location, updatedAt: input.occurredAt || now },
        createdAt: input.occurredAt || now,
        updatedAt: now,
        anonymous: input.anonymous,
        reporterName: input.anonymous ? undefined : input.reporterName?.trim(),
        reporterPhone: input.anonymous ? undefined : input.reporterPhone?.trim(),
        requiredResourceType: input.requiredResourceType,
        assignedTeamId: null,
        shortageWarning: hasShortage,
        shortageNote: hasShortage
          ? `No ${input.requiredResourceType} is currently Available. Reallocation may be required.`
          : undefined,
        isSampleData: false,
      };

      const logs: ActivityLogEntry[] = [
        {
          id: `LOG-${Date.now()}-1`,
          timestamp: now,
          actor: 'Citizen',
          actionType: 'REPORT_SUBMITTED',
          incidentId: newId,
          summary: `${input.anonymous ? 'Anonymous' : 'Identified'} ${input.priority} ${input.category} report ${newId} submitted at ${input.location.addressLabel}.`,
        },
        ...(hasShortage
          ? [
              {
                id: `LOG-${Date.now()}-2`,
                timestamp: now,
                actor: 'System' as const,
                actionType: 'SHORTAGE_DETECTED' as const,
                incidentId: newId,
                summary: `Resource shortage flagged for ${newId}: all ${input.requiredResourceType} units deployed.`,
              },
            ]
          : []),
      ];

      return {
        ...prev,
        incidents: [created, ...prev.incidents],
        activityLogs: [...logs, ...prev.activityLogs],
      };
    });

    setSelectedIncidentId(newId);
    return created;
  }, []);

  const setActiveCitizenIncidentId = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, activeCitizenIncidentId: id }));
  }, []);

  const addTrustedContact = useCallback(
    (contact: Omit<TrustedContact, 'id' | 'addedAt'>) => {
      const now = new Date().toISOString();
      const newContact: TrustedContact = {
        ...contact,
        id: `TC-${Date.now()}`,
        addedAt: now,
      };
      setState((prev) => ({
        ...prev,
        contacts: contact.isPrimary
          ? [newContact, ...prev.contacts.map((c) => ({ ...c, isPrimary: false }))]
          : [...prev.contacts, newContact],
      }));
    },
    []
  );

  const updateTrustedContact = useCallback(
    (id: string, updates: Partial<Omit<TrustedContact, 'id' | 'addedAt'>>) => {
      setState((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) => {
          if (c.id === id) return { ...c, ...updates };
          if (updates.isPrimary) return { ...c, isPrimary: false };
          return c;
        }),
      }));
    },
    []
  );

  const deleteTrustedContact = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((c) => c.id !== id),
    }));
  }, []);

  const setPrimaryContact = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      contacts: prev.contacts.map((c) => ({ ...c, isPrimary: c.id === id })),
    }));
  }, []);

  const acknowledgeIncident = useCallback((incidentId: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.incidents.find((i) => i.id === incidentId);
      if (!target) return prev;
      const nextStatus: IncidentStatus =
        target.status === 'SOS Alert Generated' || target.status === 'Alert Received'
          ? 'Responder Acknowledged'
          : target.status;

      return {
        ...prev,
        incidents: prev.incidents.map((inc) =>
          inc.id === incidentId
            ? {
                ...inc,
                status: nextStatus,
                acknowledgedAt: inc.acknowledgedAt ?? now,
                updatedAt: now,
              }
            : inc
        ),
        activityLogs: [
          {
            id: `LOG-${Date.now()}`,
            timestamp: now,
            actor: 'Responder',
            actionType: 'ACKNOWLEDGED',
            incidentId,
            summary: `Responder acknowledged ${target.priority} incident ${incidentId}.`,
          },
          ...prev.activityLogs,
        ],
      };
    });
  }, []);

  const updateIncidentPriority = useCallback(
    (incidentId: string, priority: IncidentPriority) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        incidents: prev.incidents.map((inc) =>
          inc.id === incidentId ? { ...inc, priority, updatedAt: now } : inc
        ),
        activityLogs: [
          {
            id: `LOG-${Date.now()}`,
            timestamp: now,
            actor: 'Responder',
            actionType: 'STATUS_UPDATED',
            incidentId,
            summary: `Updated priority of ${incidentId} to ${priority}.`,
          },
          ...prev.activityLogs,
        ],
      }));
    },
    []
  );

  const updateIncidentStatus = useCallback((incidentId: string, status: IncidentStatus) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.incidents.find((i) => i.id === incidentId);
      if (!target) return prev;

      const isCompleted = status === 'Assistance Completed';
      const releasedTeamId = isCompleted ? target.assignedTeamId : null;

      const updatedIncidents = prev.incidents.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              status,
              updatedAt: now,
              acknowledgedAt:
                inc.acknowledgedAt ??
                (status !== 'SOS Alert Generated' && status !== 'Alert Received' ? now : undefined),
              completedAt: isCompleted ? now : inc.completedAt,
              assignedTeamId: isCompleted ? null : inc.assignedTeamId,
              shortageWarning: isCompleted ? false : inc.shortageWarning,
              shortageNote: isCompleted ? undefined : inc.shortageNote,
            }
          : inc
      );

      const updatedTeams = releasedTeamId
        ? prev.teams.map((t) =>
            t.id === releasedTeamId
              ? { ...t, status: 'Available' as const, assignedIncidentId: null, lastUpdated: now }
              : t
          )
        : prev.teams;

      const shouldStopSharing = isCompleted && prev.activeCitizenIncidentId === incidentId;

      const logs: ActivityLogEntry[] = [
        {
          id: `LOG-${Date.now()}-1`,
          timestamp: now,
          actor: 'Responder',
          actionType: isCompleted ? 'COMPLETED' : 'STATUS_UPDATED',
          incidentId,
          teamId: releasedTeamId ?? target.assignedTeamId ?? undefined,
          summary: isCompleted
            ? `Marked ${incidentId} as Assistance Completed.${releasedTeamId ? ` Released ${releasedTeamId} back to Available.` : ''}`
            : `Updated ${incidentId} status to ${status}.`,
        },
        ...(shouldStopSharing
          ? [
              {
                id: `LOG-${Date.now()}-2`,
                timestamp: now,
                actor: 'System' as const,
                actionType: 'LOCATION_STOPPED' as const,
                incidentId,
                summary: `Stopped live location sharing automatically after ${incidentId} was resolved.`,
              },
            ]
          : []),
      ];

      return {
        ...prev,
        incidents: updatedIncidents,
        teams: updatedTeams,
        locationSharingActive: shouldStopSharing ? false : prev.locationSharingActive,
        activityLogs: [...logs, ...prev.activityLogs],
      };
    });
  }, []);

  const assignTeamToIncident = useCallback(
    (teamId: string, incidentId: string): { ok: boolean; error?: string } => {
      const team = state.teams.find((t) => t.id === teamId);
      const incident = state.incidents.find((i) => i.id === incidentId);

      if (!team || !incident) {
        return { ok: false, error: 'Selected team or incident could not be found.' };
      }
      if (incident.status === 'Assistance Completed') {
        return { ok: false, error: 'Cannot assign a team to a completed incident.' };
      }
      if (team.status !== 'Available' || team.assignedIncidentId !== null) {
        return {
          ok: false,
          error: `${team.name} is currently ${team.status}${team.assignedIncidentId ? ` (assigned to ${team.assignedIncidentId})` : ''}. Double assignment is prevented.`,
        };
      }
      if (team.type !== incident.requiredResourceType) {
        return {
          ok: false,
          error: `Unsuitable resource: ${incident.id} requires a ${incident.requiredResourceType}, but ${team.name} is a ${team.type}.`,
        };
      }

      const now = new Date().toISOString();
      setState((prev) => {
        const prevAssignedTeamId = incident.assignedTeamId;
        const updatedTeams = prev.teams.map((t) => {
          if (t.id === teamId) {
            return {
              ...t,
              status: 'Deployed' as const,
              assignedIncidentId: incidentId,
              location: {
                lat: incident.location.lat,
                lng: incident.location.lng,
                areaLabel: incident.location.addressLabel,
              },
              lastUpdated: now,
            };
          }
          if (prevAssignedTeamId && t.id === prevAssignedTeamId) {
            return { ...t, status: 'Available' as const, assignedIncidentId: null, lastUpdated: now };
          }
          return t;
        });

        const updatedIncidents = prev.incidents.map((inc) =>
          inc.id === incidentId
            ? {
                ...inc,
                assignedTeamId: teamId,
                status: (inc.status === 'Assistance in Progress'
                  ? 'Assistance in Progress'
                  : 'Team Assigned') as IncidentStatus,
                acknowledgedAt: inc.acknowledgedAt ?? now,
                shortageWarning: false,
                shortageNote: undefined,
                updatedAt: now,
              }
            : inc
        );

        return {
          ...prev,
          teams: updatedTeams,
          incidents: updatedIncidents,
          activityLogs: [
            {
              id: `LOG-${Date.now()}`,
              timestamp: now,
              actor: 'Responder',
              actionType: 'TEAM_ASSIGNED',
              incidentId,
              teamId,
              summary: `Assigned ${team.name} (${team.callSign}) to ${incident.priority} incident ${incidentId}.`,
            },
            ...prev.activityLogs,
          ],
        };
      });

      return { ok: true };
    },
    [state.incidents, state.teams]
  );

  const releaseTeam = useCallback((teamId: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const team = prev.teams.find((t) => t.id === teamId);
      if (!team) return prev;
      const oldIncidentId = team.assignedIncidentId;

      const updatedTeams = prev.teams.map((t) =>
        t.id === teamId
          ? { ...t, status: 'Available' as const, assignedIncidentId: null, lastUpdated: now }
          : t
      );

      const updatedIncidents = oldIncidentId
        ? prev.incidents.map((inc) => {
            if (inc.id !== oldIncidentId) return inc;
            const stillActive = inc.status !== 'Assistance Completed';
            return {
              ...inc,
              assignedTeamId: null,
              status: stillActive ? ('Responder Acknowledged' as const) : inc.status,
              shortageWarning: stillActive,
              shortageNote: stillActive
                ? `Assigned team ${team.callSign} was released manually while incident remains active.`
                : undefined,
              updatedAt: now,
            };
          })
        : prev.incidents;

      return {
        ...prev,
        teams: updatedTeams,
        incidents: updatedIncidents,
        activityLogs: [
          {
            id: `LOG-${Date.now()}`,
            timestamp: now,
            actor: 'Responder',
            actionType: 'TEAM_RELEASED',
            incidentId: oldIncidentId ?? undefined,
            teamId,
            summary: `Released ${team.name} (${team.callSign}) to Available${oldIncidentId ? ` from ${oldIncidentId}` : ''}.`,
          },
          ...prev.activityLogs,
        ],
      };
    });
  }, []);

  const updateTeamStatus = useCallback(
    (teamId: string, status: ResourceStatus): { ok: boolean; error?: string } => {
      const team = state.teams.find((t) => t.id === teamId);
      if (!team) return { ok: false, error: 'Team not found.' };
      if (team.assignedIncidentId && status !== 'Deployed') {
        return {
          ok: false,
          error: `Release ${team.callSign} from ${team.assignedIncidentId} before changing availability to ${status}.`,
        };
      }
      if (status === 'Deployed' && !team.assignedIncidentId) {
        return {
          ok: false,
          error: 'Assign the team to an incident instead of manually setting status to Deployed.',
        };
      }

      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        teams: prev.teams.map((t) =>
          t.id === teamId ? { ...t, status, lastUpdated: now } : t
        ),
        activityLogs: [
          {
            id: `LOG-${Date.now()}`,
            timestamp: now,
            actor: 'Responder',
            actionType: 'STATUS_UPDATED',
            teamId,
            summary: `Updated ${team.name} (${team.callSign}) availability to ${status}.`,
          },
          ...prev.activityLogs,
        ],
      }));

      return { ok: true };
    },
    [state.teams]
  );

  const reallocateTeam = useCallback(
    (input: ReallocateInput): { ok: boolean; error?: string } => {
      const team = state.teams.find((t) => t.id === input.teamId);
      const source = state.incidents.find((i) => i.id === input.sourceIncidentId);
      const target = state.incidents.find((i) => i.id === input.targetIncidentId);

      if (!team || !source || !target) {
        return { ok: false, error: 'Team, source incident, or target incident not found.' };
      }
      if (source.id === target.id) {
        return { ok: false, error: 'Source and destination incidents must be different.' };
      }
      if (team.assignedIncidentId !== source.id) {
        return { ok: false, error: `${team.callSign} is not assigned to ${source.id}.` };
      }
      if (team.type !== target.requiredResourceType) {
        return {
          ok: false,
          error: `Unsuitable reallocation: ${target.id} requires ${target.requiredResourceType}, but ${team.callSign} is ${team.type}.`,
        };
      }

      const now = new Date().toISOString();

      setState((prev) => {
        const updatedTeams = prev.teams.map((t) =>
          t.id === team.id
            ? {
                ...t,
                status: 'Deployed' as const,
                assignedIncidentId: target.id,
                location: {
                  lat: target.location.lat,
                  lng: target.location.lng,
                  areaLabel: target.location.addressLabel,
                },
                lastUpdated: now,
              }
            : t
        );

        const updatedIncidents = prev.incidents.map((inc) => {
          if (inc.id === source.id) {
            return {
              ...inc,
              assignedTeamId: null,
              status: 'Responder Acknowledged' as const,
              shortageWarning: true,
              shortageNote: `RESOURCE SHORTAGE: ${team.name} (${team.callSign}) was reallocated to ${target.priority} incident ${target.id}.`,
              updatedAt: now,
            };
          }
          if (inc.id === target.id) {
            return {
              ...inc,
              assignedTeamId: team.id,
              status: 'Team Assigned' as const,
              acknowledgedAt: inc.acknowledgedAt ?? now,
              shortageWarning: false,
              shortageNote: undefined,
              updatedAt: now,
            };
          }
          return inc;
        });

        const record: ReallocationRecord = {
          id: `REAL-${Date.now()}`,
          teamId: team.id,
          teamName: `${team.name} (${team.callSign})`,
          teamType: team.type,
          sourceIncidentId: source.id,
          sourceIncidentTitle: source.title,
          sourcePriority: source.priority,
          targetIncidentId: target.id,
          targetIncidentTitle: target.title,
          targetPriority: target.priority,
          reason: input.reason.trim() || 'Critical women safety priority escalation',
          consequenceAcknowledged: input.consequenceAcknowledged,
          performedAt: now,
        };

        const logs: ActivityLogEntry[] = [
          {
            id: `LOG-${Date.now()}-1`,
            timestamp: now,
            actor: 'Responder',
            actionType: 'REALLOCATION',
            incidentId: target.id,
            teamId: team.id,
            summary: `REALLOCATED ${team.callSign} from ${source.priority} ${source.id} to ${target.priority} ${target.id}.`,
          },
          {
            id: `LOG-${Date.now()}-2`,
            timestamp: now,
            actor: 'System',
            actionType: 'SHORTAGE_DETECTED',
            incidentId: source.id,
            summary: `Shortage warning triggered on ${source.id} following reallocation of ${team.callSign}.`,
          },
        ];

        return {
          ...prev,
          teams: updatedTeams,
          incidents: updatedIncidents,
          reallocations: [record, ...prev.reallocations],
          activityLogs: [...logs, ...prev.activityLogs],
        };
      });

      setSelectedIncidentId(target.id);
      return { ok: true };
    },
    [state.incidents, state.teams]
  );

  const openIncidentInResponder = useCallback((incidentId: string) => {
    setViewModeState('responder');
    setSelectedIncidentId(incidentId);
    setActiveTab('dashboard');
  }, []);

  const openIncidentOnMap = useCallback((incident: Incident) => {
    setFocusedMapCoord({
      lat: incident.location.lat,
      lng: incident.location.lng,
      label: `${incident.id} · ${incident.location.addressLabel}`,
    });
    setActiveTab('map');
  }, []);

  const resetDemoData = useCallback(() => {
    const initial = createInitialShieldState();
    setState(initial);
    setSelectedIncidentId('INC-2026-0101');
    setFocusedMapCoord(null);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    } catch {
      // Ignore
    }
  }, []);

  return (
    <ShieldContext.Provider
      value={{
        state,
        viewMode,
        setViewMode,
        activeTab,
        setActiveTab,
        selectedIncidentId,
        setSelectedIncidentId,
        sosModalOpen,
        setSosModalOpen,
        focusedMapCoord,
        setFocusedMapCoord,
        triggerSOS,
        updateActiveLocation,
        stopLocationSharing,
        submitIncidentReport,
        setActiveCitizenIncidentId,
        addTrustedContact,
        updateTrustedContact,
        deleteTrustedContact,
        setPrimaryContact,
        acknowledgeIncident,
        updateIncidentPriority,
        updateIncidentStatus,
        assignTeamToIncident,
        releaseTeam,
        updateTeamStatus,
        reallocateTeam,
        openIncidentInResponder,
        openIncidentOnMap,
        resetDemoData,
      }}
    >
      {children}
    </ShieldContext.Provider>
  );
};

export function useShield(): ShieldContextValue {
  const ctx = useContext(ShieldContext);
  if (!ctx) throw new Error('useShield must be used inside ShieldProvider');
  return ctx;
}
