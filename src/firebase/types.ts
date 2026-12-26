import { InterventionState, ManeuverMode, SimulationParams } from '../simulation/types';

export type WorkspaceRole = 'owner' | 'editor' | 'viewer';
export type ProjectStatus = 'planning' | 'in_progress' | 'analysis_complete' | 'archived';
export type InvitationStatus = 'pending' | 'accepted' | 'declined';

export interface UserProfileRecord {
  userId: string;
  displayName: string;
  email: string;
  photoURL?: string;
  defaultUnits?: 'metric' | 'imperial';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkspaceRefRecord {
  workspaceId: string;
  name: string;
  ownerId: string;
  role: WorkspaceRole;
  joinedAt?: unknown;
}

export interface WorkspaceRecord {
  id: string;
  name: string;
  description?: string;
  category?: string;
  icon?: string;
  visibility: 'private' | 'shared';
  archived: boolean;
  ownerId: string;
  ownerName?: string;
  projectCount?: number;
  scenarioCount?: number;
  runCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MemberRecord {
  id: string;
  userId: string;
  displayName: string;
  email?: string;
  role: WorkspaceRole;
  status: 'active' | 'pending';
  joinedAt?: unknown;
}

export interface ProjectRecord {
  id: string;
  workspaceId: string;
  title: string;
  description?: string;
  location?: string;
  category?: string;
  status: ProjectStatus;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FullScenarioConfig {
  params: SimulationParams;
  road: {
    roadWidthM: number;
    laneCount: number;
    crossingPositionM: number;
    obstructionGeometry: string;
    availableLateralM: number;
  };
  rider: {
    initialPositionM: number;
    headingDeg: number;
    brakingProfile: 'progressive' | 'threshold' | 'emergency';
    absEquipped: boolean;
  };
  pedestrian: {
    initialPositionZM: number;
    direction: 'northbound' | 'southbound';
    uncertaintySigmaS: number;
  };
  surface: {
    type: 'dry' | 'wet' | 'worn' | 'gravel';
  };
  simulation: {
    timeStepS: number;
    durationS: number;
    monteCarloSamples: number;
  };
}

export interface ScenarioRecord {
  id: string;
  workspaceId: string;
  projectId?: string;
  name: string;
  description?: string;
  configuration: FullScenarioConfig;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedSimulationSummary {
  brakingStatus: 'feasible' | 'marginal' | 'insufficient';
  steeringStatus: 'feasible' | 'marginal' | 'insufficient';
  combinedStatus: 'feasible' | 'marginal' | 'insufficient';
  minClearanceM: number;
  stoppingDistanceM: number;
  longitudinalMarginM: number;
  lateralMarginM: number;
  btn: number;
  stn: number;
  peakFrictionUtil: number;
  sightDistanceM: number;
  monteCarloFeasibleRate: number;
  stabilityFlags: string[];
}

export interface SimulationRunRecord {
  id: string;
  workspaceId: string;
  projectId?: string;
  scenarioId?: string;
  name: string;
  manoeuvreType: ManeuverMode;
  inputParameters: SimulationParams;
  results: SavedSimulationSummary;
  assumptions?: string;
  createdBy: string;
  createdAt?: unknown;
}

export interface InterventionExperimentRecord {
  id: string;
  workspaceId: string;
  projectId?: string;
  name: string;
  baseline: SimulationParams;
  intervention: {
    params: SimulationParams;
    toggles: InterventionState;
  };
  comparisonResults: {
    baselineStopDistM: number;
    modifiedStopDistM: number;
    baselineSightDistM: number;
    modifiedSightDistM: number;
    baselineMarginM: number;
    modifiedMarginM: number;
    baselineFeasiblePct: number;
    modifiedFeasiblePct: number;
    baselineClearanceM: number;
    modifiedClearanceM: number;
  };
  assumptions?: string;
  createdBy: string;
  createdAt?: unknown;
}

export interface InvitationRecord {
  id: string;
  workspaceId: string;
  workspaceName: string;
  invitedEmail: string;
  role: 'editor' | 'viewer';
  status: InvitationStatus;
  invitedBy: string;
  invitedByName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActivityLogRecord {
  id: string;
  workspaceId: string;
  userId: string;
  userName: string;
  action: string;
  target?: string;
  timestamp?: unknown;
}

export interface DossierRecord {
  id: string;
  workspaceId: string;
  projectId?: string;
  title: string;
  summary: string;
  assumptions: string;
  parameterSources: string;
  limitations: string;
  linkedScenarioIds: string[];
  linkedRunIds: string[];
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReportRecord {
  id: string;
  workspaceId: string;
  projectId?: string;
  title: string;
  format: 'pdf' | 'csv' | 'json';
  scope: 'workspace' | 'scenario' | 'intervention' | 'dossier';
  summary: string;
  createdBy: string;
  createdAt?: unknown;
}

