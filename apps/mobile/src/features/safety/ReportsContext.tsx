import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { CURRENT_USER_ID } from '@/features/social/creators';

import { createReport, hasReported, type Report, type ReportReason, type ReportTarget, type ReportTargetType } from './reports';

const STORAGE_KEY = '@fitcheck/reports';
const STORAGE_VERSION = 1;

type ReportsContextValue = {
  isHydrated: boolean;
  /** Reports this member filed, queued on the device until the moderation API exists. */
  reports: Report[];
  submitReport: (input: { target: ReportTarget; reason: ReportReason; details?: string; evidence?: Report['evidence'] }) => Promise<Report>;
  hasReported: (type: ReportTargetType, id: string) => boolean;
  reportedPostIds: string[];
};

const ReportsContext = createContext<ReportsContextValue | null>(null);

export function ReportsProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((serialized) => {
        if (!active) return;
        const parsed = serialized ? JSON.parse(serialized) as { version?: number; reports?: unknown } : null;
        if (parsed?.version === STORAGE_VERSION && Array.isArray(parsed.reports)) setReports(parsed.reports as Report[]);
        setIsHydrated(true);
      })
      .catch(() => { if (active) setIsHydrated(true); });
    return () => { active = false; };
  }, []);

  const value = useMemo<ReportsContextValue>(() => ({
    isHydrated,
    reports,
    submitReport: async (input) => {
      const report = createReport({ reporterUserId: CURRENT_USER_ID, ...input });
      // Append to what is stored now, so a failed initial load never drops earlier reports.
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed = stored ? JSON.parse(stored) as { version?: number; reports?: unknown } : null;
      const existing = parsed?.version === STORAGE_VERSION && Array.isArray(parsed.reports) ? parsed.reports as Report[] : [];
      const next = [...existing, report];
      // Persist before confirming, so a confirmed report is never lost.
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, reports: next }));
      setReports(next);
      return report;
    },
    hasReported: (type, id) => hasReported(reports, CURRENT_USER_ID, type, id),
    reportedPostIds: reports.filter((report) => report.targetType === 'post').map((report) => report.targetId),
  }), [isHydrated, reports]);

  return <ReportsContext.Provider value={value}>{children}</ReportsContext.Provider>;
}

export function useReports() {
  const value = useContext(ReportsContext);
  if (!value) throw new Error('useReports must be used inside ReportsProvider.');
  return value;
}
