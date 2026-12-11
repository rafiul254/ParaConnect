// The demo adapter (lib/seed.ts + lib/store.tsx) uses these same shapes.

export type Lang = 'bn' | 'en';
export type Role = 'resident' | 'moderator';

export type IssueCategory =
    | 'road' | 'drain' | 'streetlight' | 'waste'
    | 'water' | 'electricity' | 'mosquito' | 'other';

export type Severity = 'low' | 'medium' | 'high';
export type IssueStatus = 'reported' | 'acknowledged' | 'in_progress' | 'resolved';

export type HelpType = 'blood' | 'medicine' | 'tutoring' | 'repair' | 'transport' | 'other';
export type Urgency = 'low' | 'medium' | 'high';
export type HelpStatus = 'open' | 'fulfilled';

export type AlertType =
    | 'waterlogging' | 'manhole' | 'fire' | 'dengue'
    | 'snake' | 'crime' | 'heatwave' | 'flood' | 'other';

export type WasteType = 'organic' | 'plastic' | 'paper' | 'glass' | 'ewaste' | 'hazardous';
export type ShareType = 'give' | 'lend' | 'food';
export type CheckinStatus = 'pending' | 'ok' | 'needs_help' | 'unreachable';
export type ResourceType = 'first_aid' | 'generator' | 'boat' | 'torch' | 'water' | 'charging' | 'other';
export type ImpactType = 'waste_kg' | 'trees' | 'items_shared' | 'cleanup';

export interface User {
  id: string;
  name: string;        // Bangla display name
  nameEn: string;
  email: string;
  role: Role;
  paraId: string;
  helperPoints: number;
  avatarColor: string; // tailwind bg class for initials avatar
  phone?: string;
  /** SHA-256 hex of the password; set only for accounts created in the app. */
  passwordHash?: string;
  createdAt: string;
}

export interface Issue {
  id: string;
  paraId: string;
  reporterId: string;
  title: string;          // Bangla
  titleEn: string;
  description: string;    // Bangla
  descriptionEn: string;
  category: IssueCategory;
  severity: Severity;
  status: IssueStatus;
  lat: number;
  lng: number;
  address: string;
  addressEn?: string;
  photoUrl?: string;
  complaintBn?: string;
  complaintEn?: string;
  authorityBn?: string;
  authorityEn?: string;
  createdAt: string;
  resolvedAt?: string;
  resolvedPhotoUrl?: string;
}

export interface IssueComment {
  id: string; issueId: string; userId: string; body: string; bodyEn?: string; createdAt: string;
}

export interface StatusLog {
  id: string; issueId: string; status: IssueStatus;
  note?: string; noteEn?: string; changedBy: string; changedAt: string;
}

export interface HelpRequest {
  id: string; paraId: string; requesterId: string;
  type: HelpType; title: string; titleEn: string;
  description: string; descriptionEn: string;
  urgency: Urgency; status: HelpStatus; createdAt: string;
}

export interface HelpResponse {
  id: string; requestId: string; helperId: string; message: string; messageEn?: string; createdAt: string;
}

export interface CleanupEvent {
  id: string; paraId: string; title: string; titleEn: string;
  description: string; descriptionEn: string;
  startsAt: string; lat: number; lng: number; createdBy: string;
  beforePhoto?: string; afterPhoto?: string;
}

export interface ImpactLog {
  id: string; paraId: string; userId: string;
  type: ImpactType; value: number; createdAt: string;
}

export interface ShareItem {
  id: string; paraId: string; ownerId: string;
  title: string; titleEn: string; description: string; descriptionEn: string;
  type: ShareType; status: 'available' | 'claimed';
  photoUrl?: string; createdAt: string;
}

export interface Notice {
  id: string; paraId: string; authorId: string;
  title: string; titleEn: string; body: string; bodyEn: string;
  pinned: boolean; createdAt: string;
}

export interface Alert {
  id: string; paraId: string; authorId: string;
  type: AlertType; severity: Severity;
  title: string; titleEn: string; description: string; descriptionEn: string;
  lat: number; lng: number; radiusM: number;
  expiresAt: string; isActive: boolean; createdAt: string;
}

export interface WatchProfile {
  userId: string; needsCheckins: boolean;
  notesPrivate: string; approximateArea: string; approximateAreaEn?: string;
  okCheckinEnabled: boolean; lastOkAt?: string;
}

export interface WatchBuddy { watchUserId: string; buddyId: string; priority: number; }

export interface Checkin {
  id: string; alertId: string; watchUserId: string; buddyId: string;
  status: CheckinStatus; note?: string; noteEn?: string; updatedAt: string;
}

export interface Resource {
  id: string; paraId: string; ownerId: string;
  type: ResourceType; description: string; descriptionEn: string;
  available: boolean; lat: number; lng: number;
}

export interface AppNotification {
  id: string; userId: string; type: string;
  title: string; titleEn?: string; body: string; bodyEn?: string; link: string; read: boolean; createdAt: string;
}

export interface PickupSchedule {
  id: string; paraId: string; wasteType: WasteType;
  weekday: number; // 0 = Sunday … 6 = Saturday
  timeWindow: string; timeWindowEn?: string; notes: string; notesEn: string;
}

export interface AppState {
  userId: string | null;
  users: User[];
  issues: Issue[];
  comments: IssueComment[];
  statusLogs: StatusLog[];
  upvotes: Record<string, string[]>;          // issueId -> userIds
  helpRequests: HelpRequest[];
  helpResponses: HelpResponse[];
  events: CleanupEvent[];
  rsvps: Record<string, string[]>;            // eventId -> userIds
  shareItems: ShareItem[];
  notices: Notice[];
  alerts: Alert[];
  alertConfirmations: Record<string, string[]>; // alertId -> userIds
  watch: WatchProfile[];
  buddies: WatchBuddy[];
  checkins: Checkin[];
  resources: Resource[];
  impactLogs: ImpactLog[];
  notifications: AppNotification[];
  schedules: PickupSchedule[];
  lang: Lang;
  elderly: boolean;
  tourDone: boolean;
  seededAt?: number;
  /** Alerts a person removed from their own map and list (userId → alert ids). */
  dismissedAlerts?: Record<string, string[]>;
}
