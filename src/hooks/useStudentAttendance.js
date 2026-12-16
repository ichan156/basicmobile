import { useCallback, useEffect, useState } from 'react';
import { getStudentAttendance } from '../services/api';
import { normalizeStudentAttendance } from '../utils/attendance';
import { INITIAL_RECORDS } from '../constants/attendanceData';
import { isAdminRole } from '../utils/profile';

const POLL_INTERVAL_MS = 10000;

export default function useStudentAttendance(token, role, onUnauthorized) {
  const [records, setRecords] = useState(INITIAL_RECORDS);
  const enabled = !isAdminRole(role);

  const resetAttendance = useCallback(() => {
    setRecords(INITIAL_RECORDS);
  }, []);

  useEffect(() => {
    if (!token || !enabled) return undefined;

    let active = true;
    let inFlight = false;

    const load = async () => {
      if (!active || inFlight) return;
      inFlight = true;

      try {
        const data = await getStudentAttendance(token);
        if (!active) return;

        const apiRecords = normalizeStudentAttendance(data);
        setRecords(apiRecords);
      } catch (error) {
        if (!active) return;
        if (error?.status === 401) onUnauthorized?.();
      } finally {
        inFlight = false;
      }
    };

    load();
    const timer = setInterval(load, POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [token, enabled, onUnauthorized]);

  return { records, resetAttendance };
}