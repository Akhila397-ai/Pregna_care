import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '@/app/store';
import {
  clearCareError,
  completeCareFollowUp,
  fetchPatientCareOverview,
  scheduleCareFollowUp,
} from '../store/care.slice';

export const useCare = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { overview, loading, actionLoadingId, error } = useSelector(
    (state: RootState) => state.care
  );

  const loadCareOverview = useCallback(
    () => dispatch(fetchPatientCareOverview()),
    [dispatch]
  );

  const markFollowUpCompleted = useCallback(
    (followUpId: string) => dispatch(completeCareFollowUp(followUpId)),
    [dispatch]
  );

  const addFollowUpToSchedule = useCallback(
    (followUpId: string) => dispatch(scheduleCareFollowUp(followUpId)),
    [dispatch]
  );

  const dismissError = useCallback(
    () => dispatch(clearCareError()),
    [dispatch]
  );

  return {
    overview,
    loading,
    actionLoadingId,
    error,
    loadCareOverview,
    markFollowUpCompleted,
    addFollowUpToSchedule,
    dismissError,
  };
};
