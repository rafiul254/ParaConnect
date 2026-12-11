// Client-side store persisted to localStorage.
'use client';

import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from 'react';
import type {
  AppState, User, Issue, IssueStatus, HelpRequest, CleanupEvent, ShareItem,
  Notice, Alert, CheckinStatus, Resource, ImpactType, Lang, AppNotification,
} from './types';
import { buildInitialState } from './seed';
import { dict, type TKey } from './i18n';
import { uid, pick, numL } from './utils';
import { PARA, AVATAR_COLORS, DEMO_ACCOUNTS, statusById } from './constants';
import { hashPassword } from './auth';

// v2: notifications and several records became bilingual → old saved states are ignored.
const STORAGE_KEY = 'paraconnect-v2';
const SESSION_KEY = 'paraconnect-session';

export interface Toast { id: string; key: TKey }

interface Store {
  state: AppState;
  user: User | null;
  /** True once the saved state has been read from the browser (guards must wait for it). */
  ready: boolean;
  t: (key: TKey) => string;
  tx: (bn?: string | null, en?: string | null) => string;
  num: (n: number | string) => string;
  toasts: Toast[];
  toast: (key: TKey) => void;
  login: (userId: string) => void;
  signIn: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<'ok' | 'exists'>;
  logout: () => void;
  setLang: (l: Lang) => void;
  setElderly: (v: boolean) => void;
  setTourDone: () => void;
  addIssue: (issue: Issue) => void;
  toggleUpvote: (issueId: string) => void;
  addComment: (issueId: string, body: string) => void;
  setIssueStatus: (issueId: string, status: IssueStatus, note?: string) => void;
  addHelpRequest: (r: HelpRequest) => void;
  respondHelp: (requestId: string, message: string) => void;
  fulfillHelp: (requestId: string) => void;
  rsvp: (eventId: string) => void;
  addEvent: (e: CleanupEvent) => void;
  addImpact: (type: ImpactType, value: number) => void;
  addShareItem: (item: ShareItem) => void;
  claimItem: (id: string) => void;
  addNotice: (n: Notice) => void;
  postAlert: (a: Alert) => void;
  /** Alerts that are live for everyone (active and not expired). */
  liveAlerts: Alert[];
  /** Live alerts minus the ones this person removed from their map. */
  activeAlerts: Alert[];
  hiddenAlertCount: number;
  toggleAlertSafe: (alertId: string) => void;
  dismissAlert: (alertId: string) => void;
  restoreAlerts: () => void;
  deactivateAlert: (alertId: string) => void;
  updateCheckin: (checkinId: string, status: CheckinStatus, note?: string) => void;
  markOk: () => void;
  setWatchEnabled: (enabled: boolean) => void;
  addBuddy: (watchUserId: string, buddyId: string) => void;
  addResource: (r: Resource) => void;
  toggleResource: (id: string) => void;
  markNotificationsRead: () => void;
  simulateEmergency: () => void;
  resetDemo: () => void;
  updateSchedule: (id: string, timeWindow: string) => void;
}

const Ctx = createContext<Store | null>(null);

interface Bi { bn: string; en: string }

/** Notifications keep BOTH languages so they re-render correctly after a language switch. */
function notify(state: AppState, userId: string, type: string, title: Bi, body: Bi, link: string): AppNotification[] {
  return [...state.notifications, {
    id: uid(), userId, type, title: title.bn, titleEn: title.en, body: body.bn, bodyEn: body.en,
    link, read: false, createdAt: new Date().toISOString(),
  }];
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => buildInitialState());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const hydrated = useRef(false);
  const [ready, setReady] = useState(false);

  // Shared data lives in localStorage; who is logged in lives in sessionStorage, so two tabs can be two different people.
  useEffect(() => {
    try {
      const sessionUser = sessionStorage.getItem(SESSION_KEY) || null;
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as AppState) : null;
      if (parsed && Array.isArray(parsed.issues) && Array.isArray(parsed.users)) {
        // Demo data older than 5 days is regenerated so times and alert expiry stay realistic.
        const stale = !parsed.seededAt || Date.now() - parsed.seededAt > 5 * 864e5;
        setState({
          ...(stale ? { ...buildInitialState(), lang: parsed.lang, elderly: parsed.elderly, tourDone: parsed.tourDone } : parsed),
          userId: sessionUser,
        });
      } else {
        setState((s) => ({ ...s, userId: sessionUser }));
      }
    } catch { /* corrupted storage → keep seed */ }
    hydrated.current = true;
    setReady(true);
  }, []);

  // Real-time updates between tabs/windows (e.g. a buddy's check-in appears for the moderator immediately).
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const incoming = JSON.parse(e.newValue) as AppState;
        setState((s) => ({ ...incoming, userId: s.userId }));
      } catch { /* ignore partial writes */ }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => { document.documentElement.lang = state.lang; }, [state.lang]);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, userId: null }));
      if (state.userId) sessionStorage.setItem(SESSION_KEY, state.userId);
      else sessionStorage.removeItem(SESSION_KEY);
    } catch { /* quota */ }
  }, [state]);

  const toast = useCallback((key: TKey) => {
    const id = uid();
    setToasts((prev) => [...prev.slice(-2), { id, key }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 3500);
  }, []);

  const t = useCallback((key: TKey) => dict[state.lang][key] ?? key, [state.lang]);
  const tx = useCallback((bn?: string | null, en?: string | null) => pick(state.lang, bn, en), [state.lang]);
  const num = useCallback((n: number | string) => numL(n, state.lang), [state.lang]);
  const liveAlerts = useMemo(() => state.alerts.filter((a) => a.isActive && new Date(a.expiresAt) > new Date()), [state.alerts]);
  const dismissed = state.userId ? state.dismissedAlerts?.[state.userId] : undefined;
  const activeAlerts = useMemo(() => liveAlerts.filter((a) => !dismissed?.includes(a.id)), [liveAlerts, dismissed]);
  const user = useMemo(() => state.users.find((u) => u.id === state.userId) ?? null, [state.users, state.userId]);

  const login = useCallback((userId: string) => {
    setState((s) => ({ ...s, userId }));
    toast('toastLoggedIn');
  }, [toast]);

  const signIn = useCallback(async (email: string, password: string) => {
    const wanted = email.trim().toLowerCase();
    const demo = DEMO_ACCOUNTS.find((a) => a.email === wanted);
    if (demo) {
      if (demo.password !== password) return false;
      login(demo.userId);
      return true;
    }
    const account = state.users.find((u) => u.email.toLowerCase() === wanted);
    if (!account?.passwordHash || account.passwordHash !== (await hashPassword(password))) return false;
    login(account.id);
    return true;
  }, [login, state.users]);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const wanted = email.trim().toLowerCase();
    if (state.users.some((u) => u.email.toLowerCase() === wanted)) return 'exists' as const;
    const id = uid();
    const newUser: User = {
      id, name: name.trim(), nameEn: name.trim(), email: wanted, role: 'resident', paraId: PARA.id,
      helperPoints: 0, avatarColor: AVATAR_COLORS[state.users.length % AVATAR_COLORS.length],
      passwordHash: await hashPassword(password), createdAt: new Date().toISOString(),
    };
    setState((s) => ({ ...s, users: [...s.users, newUser], userId: id }));
    toast('toastLoggedIn');
    return 'ok' as const;
  }, [state.users, toast]);

  const logout = useCallback(() => {
    setState((s) => ({ ...s, userId: null }));
    toast('toastLoggedOut');
  }, [toast]);

  const setLang = useCallback((lang: Lang) => setState((s) => ({ ...s, lang })), []);
  const setElderly = useCallback((elderly: boolean) => setState((s) => ({ ...s, elderly })), []);
  const setTourDone = useCallback(() => setState((s) => ({ ...s, tourDone: true })), []);

  const addIssue = useCallback((issue: Issue) => {
    setState((s) => ({
      ...s,
      issues: [issue, ...s.issues],
      statusLogs: [...s.statusLogs, { id: uid(), issueId: issue.id, status: 'reported', changedBy: issue.reporterId, changedAt: issue.createdAt }],
      upvotes: { ...s.upvotes, [issue.id]: [] },
    }));
    toast('toastIssuePosted');
  }, [toast]);

  const toggleUpvote = useCallback((issueId: string) => {
    setState((s) => {
      if (!s.userId) return s;
      const list = s.upvotes[issueId] ?? [];
      const has = list.includes(s.userId);
      return { ...s, upvotes: { ...s.upvotes, [issueId]: has ? list.filter((u) => u !== s.userId) : [...list, s.userId] } };
    });
  }, []);

  const addComment = useCallback((issueId: string, body: string) => {
    setState((s) => {
      if (!s.userId) return s;
      return { ...s, comments: [...s.comments, { id: uid(), issueId, userId: s.userId, body, createdAt: new Date().toISOString() }] };
    });
    toast('toastCommentAdded');
  }, [toast]);

  const setIssueStatus = useCallback((issueId: string, status: IssueStatus, note?: string) => {
    setState((s) => {
      const issue = s.issues.find((i) => i.id === issueId);
      if (!issue) return s;
      let next: AppState = {
        ...s,
        issues: s.issues.map((i) => (i.id === issueId
            ? { ...i, status, resolvedAt: status === 'resolved' ? new Date().toISOString() : i.resolvedAt }
            : i)),
        statusLogs: [...s.statusLogs, { id: uid(), issueId, status, note, noteEn: note, changedBy: s.userId ?? 'u2', changedAt: new Date().toISOString() }],
      };
      next = { ...next, notifications: notify(next, issue.reporterId, 'issue',
            { bn: 'আপনার রিপোর্টের অবস্থা বদলেছে', en: 'Your report status changed' },
            { bn: `“${issue.title}” এখন: ${statusById(status).bn}`, en: `“${issue.titleEn}” is now: ${statusById(status).en}` },
            `/issues/${issueId}`) };
      return next;
    });
    toast('toastStatusUpdated');
  }, [toast]);

  const addHelpRequest = useCallback((r: HelpRequest) => {
    setState((s) => ({ ...s, helpRequests: [r, ...s.helpRequests] }));
    toast('toastHelpPosted');
  }, [toast]);

  const respondHelp = useCallback((requestId: string, message: string) => {
    setState((s) => {
      if (!s.userId) return s;
      const req = s.helpRequests.find((h) => h.id === requestId);
      let next: AppState = { ...s, helpResponses: [...s.helpResponses, { id: uid(), requestId, helperId: s.userId, message, createdAt: new Date().toISOString() }] };
      if (req) next = { ...next, notifications: notify(next, req.requesterId, 'help',
            { bn: 'আপনার অনুরোধে সাড়া এসেছে', en: 'Someone responded to your request' },
            { bn: req.title, en: req.titleEn }, '/help') };
      return next;
    });
    toast('toastResponseSent');
  }, [toast]);

  const fulfillHelp = useCallback((requestId: string) => {
    setState((s) => {
      const req = s.helpRequests.find((h) => h.id === requestId);
      let next: AppState = { ...s, helpRequests: s.helpRequests.map((h) => (h.id === requestId ? { ...h, status: 'fulfilled' as const } : h)) };
      const helpers = s.helpResponses.filter((r) => r.requestId === requestId).map((r) => r.helperId);
      next = { ...next, users: next.users.map((u) => (helpers.includes(u.id) ? { ...u, helperPoints: u.helperPoints + 10 } : u)) };
      if (req) next = { ...next, notifications: notify(next, req.requesterId, 'help',
            { bn: 'অনুরোধ পূরণ হয়েছে', en: 'Your request was fulfilled' },
            { bn: req.title, en: req.titleEn }, '/help') };
      return next;
    });
    toast('toastFulfilled');
  }, [toast]);

  const rsvp = useCallback((eventId: string) => {
    setState((s) => {
      if (!s.userId) return s;
      const list = s.rsvps[eventId] ?? [];
      const has = list.includes(s.userId);
      return { ...s, rsvps: { ...s.rsvps, [eventId]: has ? list.filter((u) => u !== s.userId) : [...list, s.userId] } };
    });
    toast('toastRsvp');
  }, [toast]);

  const addEvent = useCallback((e: CleanupEvent) => {
    setState((s) => ({ ...s, events: [e, ...s.events] }));
    toast('toastDriveCreated');
  }, [toast]);

  const addImpact = useCallback((type: ImpactType, value: number) => {
    setState((s) => {
      if (!s.userId) return s;
      return { ...s, impactLogs: [...s.impactLogs, { id: uid(), paraId: PARA.id, userId: s.userId, type, value, createdAt: new Date().toISOString() }] };
    });
    toast('toastImpactAdded');
  }, [toast]);

  const addShareItem = useCallback((item: ShareItem) => {
    setState((s) => ({ ...s, shareItems: [item, ...s.shareItems] }));
    toast('toastItemAdded');
  }, [toast]);

  const claimItem = useCallback((id: string) => {
    setState((s) => ({ ...s, shareItems: s.shareItems.map((i) => (i.id === id ? { ...i, status: 'claimed' as const } : i)) }));
    toast('toastClaimed');
  }, [toast]);

  const addNotice = useCallback((n: Notice) => {
    setState((s) => ({ ...s, notices: [n, ...s.notices] }));
    toast('toastNoticePosted');
  }, [toast]);

  const postAlert = useCallback((a: Alert) => {
    setState((s) => {
      const checkins = s.watch
          .filter((w) => w.needsCheckins)
          .map((w) => {
            const buddy = s.buddies.find((b) => b.watchUserId === w.userId);
            return buddy ? { id: uid(), alertId: a.id, watchUserId: w.userId, buddyId: buddy.buddyId, status: 'pending' as const, updatedAt: new Date().toISOString() } : null;
          })
          .filter(Boolean) as AppState['checkins'];
      let next: AppState = { ...s, alerts: [a, ...s.alerts], checkins: [...s.checkins, ...checkins] };
      checkins.forEach((c) => {
        next = { ...next, notifications: notify(next, c.buddyId, 'checkin',
              { bn: 'নতুন সতর্কতা — চেক-ইন দরকার', en: 'New alert — check-in needed' },
              { bn: a.title, en: a.titleEn }, '/safety') };
      });
      return next;
    });
    toast('toastAlertPosted');
  }, [toast]);

  const toggleAlertSafe = useCallback((alertId: string) => {
    setState((s) => {
      if (!s.userId) return s;
      const list = s.alertConfirmations[alertId] ?? [];
      const next = list.includes(s.userId) ? list.filter((id) => id !== s.userId) : [...list, s.userId];
      return { ...s, alertConfirmations: { ...s.alertConfirmations, [alertId]: next } };
    });
  }, []);

  const dismissAlert = useCallback((alertId: string) => {
    setState((s) => {
      if (!s.userId) return s;
      const mine = s.dismissedAlerts?.[s.userId] ?? [];
      return { ...s, dismissedAlerts: { ...s.dismissedAlerts, [s.userId]: [...mine, alertId] } };
    });
    toast('toastAlertHidden');
  }, [toast]);

  const restoreAlerts = useCallback(() => {
    setState((s) => (s.userId ? { ...s, dismissedAlerts: { ...s.dismissedAlerts, [s.userId]: [] } } : s));
  }, []);

  const deactivateAlert = useCallback((alertId: string) => {
    setState((s) => ({ ...s, alerts: s.alerts.map((a) => (a.id === alertId ? { ...a, isActive: false } : a)) }));
    toast('toastAlertDeactivated');
  }, [toast]);

  const updateCheckin = useCallback((checkinId: string, status: CheckinStatus, note?: string) => {
    setState((s) => {
      const ck = s.checkins.find((c) => c.id === checkinId);
      let next: AppState = {
        ...s,
        checkins: s.checkins.map((c) => (c.id === checkinId ? { ...c, status, note, updatedAt: new Date().toISOString() } : c)),
      };
      if (ck && status === 'needs_help') {
        s.users.filter((u) => u.role === 'moderator').forEach((m) => {
          next = { ...next, notifications: notify(next, m.id, 'checkin',
                { bn: 'সাহায্য দরকার — চেক-ইন', en: 'Help needed — check-in' },
                { bn: 'একজন প্রতিবেশী সাহায্য চেয়েছেন', en: 'A neighbour has asked for help' }, '/moderator') };
        });
      }
      return next;
    });
    toast('toastCheckinSaved');
  }, [toast]);

  const markOk = useCallback(() => {
    setState((s) => {
      if (!s.userId) return s;
      const now = new Date().toISOString();
      let next: AppState = {
        ...s,
        watch: s.watch.map((w) => (w.userId === s.userId ? { ...w, lastOkAt: now } : w)),
      };
      const me = s.users.find((u) => u.id === s.userId);
      s.buddies.filter((b) => b.watchUserId === s.userId).forEach((b) => {
        next = {
          ...next,
          notifications: notify(next, b.buddyId, 'checkin',
              { bn: 'প্রতিবেশী ভালো আছেন', en: 'Neighbour is safe' },
              { bn: `${me?.name ?? ''} “আমি ভালো আছি” চিহ্নিত করেছেন`, en: `${me?.nameEn ?? ''} marked “I'm OK”` }, '/safety'),
        };
      });
      return next;
    });
    toast('toastOkMarked');
  }, [toast]);

  const setWatchEnabled = useCallback((enabled: boolean) => {
    setState((s) => {
      if (!s.userId) return s;
      const existing = s.watch.find((w) => w.userId === s.userId);
      if (existing) {
        return { ...s, watch: s.watch.map((w) => (w.userId === s.userId ? { ...w, needsCheckins: enabled, okCheckinEnabled: enabled } : w)) };
      }
      return { ...s, watch: [...s.watch, { userId: s.userId, needsCheckins: enabled, notesPrivate: '', approximateArea: 'পাড়ার কেন্দ্র', approximateAreaEn: 'Para centre', okCheckinEnabled: enabled }] };
    });
    toast('toastWatchUpdated');
  }, [toast]);

  const addBuddy = useCallback((watchUserId: string, buddyId: string) => {
    setState((s) => {
      if (s.buddies.some((b) => b.watchUserId === watchUserId && b.buddyId === buddyId)) return s;
      const priority = s.buddies.filter((b) => b.watchUserId === watchUserId).length + 1;
      return { ...s, buddies: [...s.buddies, { watchUserId, buddyId, priority }] };
    });
    toast('toastBuddyAdded');
  }, [toast]);

  const addResource = useCallback((r: Resource) => {
    setState((s) => ({ ...s, resources: [r, ...s.resources] }));
    toast('toastResourceAdded');
  }, [toast]);

  const toggleResource = useCallback((id: string) => {
    setState((s) => ({ ...s, resources: s.resources.map((r) => (r.id === id ? { ...r, available: !r.available } : r)) }));
  }, []);

  const markNotificationsRead = useCallback(() => {
    setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.userId === s.userId ? { ...n, read: true } : n)) }));
  }, []);

  const simulateEmergency = useCallback(() => {
    const alert: Alert = {
      id: uid(), paraId: PARA.id, authorId: state.userId ?? 'u2',
      type: 'flood', severity: 'high',
      title: 'বন্যা সতর্কতা — জরুরি', titleEn: 'Flood alert — emergency',
      description: 'ভারী বৃষ্টিতে পাড়ার নিচু এলাকায় বন্যা দেখা দিয়েছে। দুর্বল প্রতিবেশীদের খোঁজ নিন।',
      descriptionEn: 'Flooding has started in the low-lying areas after heavy rain. Check on vulnerable neighbours.',
      lat: PARA.centerLat + 0.006, lng: PARA.centerLng + 0.004, radiusM: 500,
      expiresAt: new Date(Date.now() + 6 * 3600000).toISOString(), isActive: true,
      createdAt: new Date().toISOString(),
    };
    postAlert(alert);
    toast('toastEmergencySimulated');
  }, [postAlert, state.userId, toast]);

  const resetDemo = useCallback(() => {
    setState(buildInitialState());
    toast('resetDone');
  }, [toast]);

  const updateSchedule = useCallback((id: string, timeWindow: string) => {
    setState((s) => ({ ...s, schedules: s.schedules.map((r) => (r.id === id ? { ...r, timeWindow, timeWindowEn: timeWindow } : r)) }));
    toast('toastScheduleSaved');
  }, [toast]);

  const value = useMemo<Store>(() => ({
    state, user, ready, t, tx, num, toasts, toast,
    login, signIn, register, logout, setLang, setElderly, setTourDone,
    addIssue, toggleUpvote, addComment, setIssueStatus,
    addHelpRequest, respondHelp, fulfillHelp,
    rsvp, addEvent, addImpact, addShareItem, claimItem, addNotice,
    postAlert, toggleAlertSafe, dismissAlert, restoreAlerts, liveAlerts, activeAlerts, hiddenAlertCount: liveAlerts.length - activeAlerts.length, deactivateAlert, updateCheckin, markOk,
    setWatchEnabled, addBuddy, addResource, toggleResource,
    markNotificationsRead, simulateEmergency, resetDemo, updateSchedule,
  }), [
    state, user, ready, t, tx, num, toasts, toast, login, signIn, register, logout, setLang, setElderly, setTourDone,
    addIssue, toggleUpvote, addComment, setIssueStatus, addHelpRequest, respondHelp,
    fulfillHelp, rsvp, addEvent, addImpact, addShareItem, claimItem, addNotice,
    postAlert, toggleAlertSafe, dismissAlert, restoreAlerts, liveAlerts, activeAlerts, deactivateAlert, updateCheckin, markOk, setWatchEnabled,
    addBuddy, addResource, toggleResource, markNotificationsRead, simulateEmergency, resetDemo, updateSchedule,
  ]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
