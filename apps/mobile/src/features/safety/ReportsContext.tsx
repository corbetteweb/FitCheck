import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { CURRENT_USER_ID } from '@/features/social/creators';

import { createReport, hasReported, markSubmitted, type Report, type ReportReason, type ReportTarget, type ReportTargetType } from './reports';
import { reportsApiEnabled, uploadReport } from './reportsService';

const STORAGE_KEY = '@fitcheck/reports';
const STORAGE_VERSION = 1;

type ReportsContextValue = {
  isHydrated: boolean;
  /** Reports this member filed. Each is saved on the device first, then sent to the moderation API. */
  reports: Report[];
  submitReport: (input: { target: ReportTarget; reason: ReportReason; details?: string; evidence?: Report['evidence'] }) => Promise<Report>;
  hasReported: (type: ReportTargetType, id: string) => boolean;
  reportedPostIds: string[];
};

const ReportsContext = createContext<ReportsContextValue | null>(null);

async function readStored(): Promise<Report[]> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  const parsed = stored ? JSON.parse(stored) as { version?: number; reports?: unknown } : null;
  return parsed?.version === STORAGE_VERSION && Array.isArray(parsed.reports) ? parsed.reports as Report[] : [];
}

export function ReportsProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const syncing = useRef(false);
  const again = useRef(false);

  /**
   * Send queued reports to the moderation API. Stops at the first failure (offline, rate
   * limited) and tries again on the next launch or report; the API ignores repeats.
   */
  const sendQueued = useCallback(async () => {
    if (!reportsApiEnabled) return;
    if (syncing.current) {
      again.current = true;
      return;
    }
    syncing.current = true;
    again.current = false;
    let sentAll = false;
    try {
      const queued = (await readStored()).filter((report) => report.status === 'queued');
      const receipts: Record<string, { id: string; receivedAt: string }> = {};
      for (const report of queued) {
        try {
          receipts[report.id] = await uploadReport(report);
        } catch {
          break;
        }
      }
      sentAll = Object.keys(receipts).length === queued.length;
      if (!Object.keys(receipts).length) return;
      // Re-read so a report filed during the upload is kept.
      const next = markSubmitted(await readStored(), receipts);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, reports: next }));
      setReports(next);
    } catch {
      // Storage failed; the reports stay queued.
    } finally {
      syncing.current = false;
      // A report filed during this upload is sent now, unless the API is unreachable.
      if (again.current && sentAll) void sendQueued();
    }
  }, []);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((serialized) => {
        if (!active) return;
        const parsed = serialized ? JSON.parse(serialized) as { version?: number; reports?: unknown } : null;
        if (parsed?.version === STORAGE_VERSION && Array.isArray(parsed.reports)) setReports(parsed.reports as Report[]);
        setIsHydrated(true);
        void sendQueued();
      })
      .catch(() => { if (active) setIsHydrated(true); });
    return () => { active = false; };
  }, [sendQueued]);

  const value = useMemo<ReportsContextValue>(() => ({
    isHydrated,
    reports,
    submitReport: async (input) => {
      const report = createReport({ reporterUserId: CURRENT_USER_ID, ...input });
      // Append to what is stored now, so a failed initial load never drops earlier reports.
      const next = [...await readStored(), report];
      // Persist before confirming, so a confirmed report is never lost.
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, reports: next }));
      setReports(next);
      void sendQueued();
      return report;
    },
    hasReported: (type, id) => hasReported(reports, CURRENT_USER_ID, type, id),
    reportedPostIds: reports.filter((report) => report.targetType === 'post').map((report) => report.targetId),
  }), [isHydrated, reports, sendQueued]);

  return <ReportsContext.Provider value={value}>{children}</ReportsContext.Provider>;
}

export function useReports() {
  const value = useContext(ReportsContext);
  if (!value) throw new Error('useReports must be used inside ReportsProvider.');
  return value;
}
