export type ViewMode = 'citizen' | 'responder';

export type NavTab =
  | 'dashboard'
  | 'sos'
  | 'report'
  | 'tracking'
  | 'contacts'
  | 'teams'
  | 'reallocation'
  | 'facilities'
  | 'map'
  | 'analytics'
  | 'safety-info';

export type IncidentCategory =
  | 'SOS Emergency'
  | 'Harassment'
  | 'Stalking'
  | 'Unsafe Public Location'
  | 'Suspicious Activity'
  | 'Threats or Intimidation'
  | 'Missing Person'
  | 'Other Safety Concern';

export type IncidentPriority = 'Critical' | 'High' | 'Medium' | 'Low';

export type IncidentStatus =
  | 'SOS Alert Generated'
  | 'Alert Received'
  | 'Responder Acknowledged'
  | 'Team Assigned'
  | 'Assistance in Progress'
  | 'Assistance Completed';

export type LocationSource = 'GPS' | 'Manual' | 'Simulated';

export interface GeoLocation {
  lat: number;
  lng: number;
  accuracyMeters: number | null;
  source: LocationSource;
  addressLabel: string;
  updatedAt: string;
}

export type ResourceType =
  | 'Women Safety Response Team'
  | 'Police Response Team'
  | 'Emergency Medical Team'
  | 'Ambulance'
  | 'Support and Assistance Team';

export type ResourceStatus = 'Available' | 'Deployed' | 'Unavailable' | 'Maintenance';

export interface Incident {
  id: string;
  isSOS: boolean;
  isUserSessionSOS?: boolean;
  category: IncidentCategory;
  priority: IncidentPriority;
  status: IncidentStatus;
  title: string;
  description: string;
  location: GeoLocation;
  createdAt: string;
  updatedAt: string;
  anonymous: boolean;
  reporterName?: string;
  reporterPhone?: string;
  requiredResourceType: ResourceType;
  assignedTeamId: string | null;
  acknowledgedAt?: string;
  completedAt?: string;
  shortageWarning: boolean;
  shortageNote?: string;
  isSampleData?: boolean;
}

export interface ResponseTeam {
  id: string;
  name: string;
  callSign: string;
  type: ResourceType;
  status: ResourceStatus;
  assignedIncidentId: string | null;
  location: {
    lat: number;
    lng: number;
    areaLabel: string;
  };
  personnelCount: number;
  contactChannel: string;
  lastUpdated: string;
  isSampleData?: boolean;
}

export interface TrustedContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  isPrimary: boolean;
  addedAt: string;
}

export interface ContactNotification {
  id: string;
  incidentId: string;
  contactId: string;
  contactName: string;
  contactPhone: string;
  relationship: string;
  status: 'Simulated Alert Sent' | 'Acknowledged (Simulated)';
  sentAt: string;
  messagePreview: string;
}

export type FacilityCategory =
  | 'Women Safety Shelter'
  | 'Police Station'
  | 'Hospital'
  | 'Emergency Medical Centre'
  | 'Women Assistance Centre'
  | 'Community Support Centre';

export interface SafeFacility {
  id: string;
  name: string;
  category: FacilityCategory;
  address: string;
  lat: number;
  lng: number;
  phone: string;
  availability: 'Open 24/7' | 'Available' | 'Limited Capacity' | 'Daytime Hours';
  capacityInfo?: string;
  safetyInstructions: string;
  isSampleData: boolean;
}

export interface ReallocationRecord {
  id: string;
  teamId: string;
  teamName: string;
  teamType: ResourceType;
  sourceIncidentId: string;
  sourceIncidentTitle: string;
  sourcePriority: IncidentPriority;
  targetIncidentId: string;
  targetIncidentTitle: string;
  targetPriority: IncidentPriority;
  reason: string;
  consequenceAcknowledged: string;
  performedAt: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: 'Citizen' | 'Responder' | 'System';
  actionType:
    | 'SOS_TRIGGERED'
    | 'LOCATION_SHARED'
    | 'LOCATION_STOPPED'
    | 'REPORT_SUBMITTED'
    | 'ACKNOWLEDGED'
    | 'TEAM_ASSIGNED'
    | 'TEAM_RELEASED'
    | 'STATUS_UPDATED'
    | 'REALLOCATION'
    | 'SHORTAGE_DETECTED'
    | 'COMPLETED'
    | 'CONTACT_NOTIFIED';
  incidentId?: string;
  teamId?: string;
  summary: string;
}

export interface ShieldState {
  incidents: Incident[];
  teams: ResponseTeam[];
  contacts: TrustedContact[];
  notifications: ContactNotification[];
  facilities: SafeFacility[];
  reallocations: ReallocationRecord[];
  activityLogs: ActivityLogEntry[];
  activeCitizenIncidentId: string | null;
  locationSharingActive: boolean;
  citizenLocation: GeoLocation | null;
}
