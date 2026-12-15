import { useCallback, useEffect, useState } from 'react';
import { fetchDashboard, updateVisitAction } from '../api/visits';
import { startAlarmLoop, stopAlarmLoop } from '../utils/alarmAudio';
import type { DashboardData, Visit } from '../types/domain';

export function useAlarmScheduler(enabled: boolean, alarmTone = 'chime') {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dueAlarms, setDueAlarms] = useState<Visit[]>([]);

  const refreshDashboard = useCallback(async (silent = false) => {
    if (!enabled) return;
    try {
      const data = await fetchDashboard(silent);
      setDashboard(data);
      setDueAlarms(data.dueAlarms || []);
    } catch {
      // Ignore transient polling errors
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      stopAlarmLoop();
      return;
    }
    refreshDashboard(false);
    const timer = window.setInterval(() => refreshDashboard(true), 20000);
    const onFocus = () => refreshDashboard(true);
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      stopAlarmLoop();
    };
  }, [enabled, refreshDashboard]);

  useEffect(() => {
    if (dueAlarms.length > 0) {
      startAlarmLoop(alarmTone);
    } else {
      stopAlarmLoop();
    }
  }, [dueAlarms.length, alarmTone]);

  const confirmAlarm = async (visitId: string) => {
    stopAlarmLoop();
    await updateVisitAction(visitId, { action: 'confirm_alarm' });
    setDueAlarms((prev) => prev.filter((a) => a.id !== visitId));
    await refreshDashboard();
  };

  const snoozeAlarm = async (visitId: string, minutes = 15) => {
    stopAlarmLoop();
    await updateVisitAction(visitId, { action: 'snooze_alarm', snooze_minutes: minutes });
    setDueAlarms((prev) => prev.filter((a) => a.id !== visitId));
    await refreshDashboard();
  };

  return { dashboard, dueAlarms, refreshDashboard, confirmAlarm, snoozeAlarm };
}
