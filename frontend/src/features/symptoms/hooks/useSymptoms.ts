import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import {
  clearSymptomMessages,
  createSymptomThunk,
  deleteSymptomThunk,
  fetchSymptomAnalyticsThunk,
  fetchSymptomsThunk,
  resetSymptomFilters,
  setSymptomFilters,
  updateSymptomThunk,
} from '../store/symptom.slice';
import type {
  CreateSymptomPayload,
  SymptomFilterParams,
  UpdateSymptomPayload,
} from '../types/symptom.types';

export const useSymptoms = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.symptoms);

  const loadSymptoms = useCallback(
    (filters: SymptomFilterParams) => dispatch(fetchSymptomsThunk(filters)),
    [dispatch]
  );

  const loadAnalytics = useCallback(
    (range?: { startDate?: string; endDate?: string }) =>
      dispatch(fetchSymptomAnalyticsThunk(range)),
    [dispatch]
  );

  const updateFilters = useCallback(
    (partial: Partial<SymptomFilterParams>) => dispatch(setSymptomFilters(partial)),
    [dispatch]
  );

  const clearFilters = useCallback(() => dispatch(resetSymptomFilters()), [dispatch]);

  const clearMessages = useCallback(
    () => dispatch(clearSymptomMessages()),
    [dispatch]
  );

  const createSymptom = useCallback(
    async (payload: CreateSymptomPayload): Promise<boolean> => {
      const result = await dispatch(createSymptomThunk(payload));
      return createSymptomThunk.fulfilled.match(result);
    },
    [dispatch]
  );

  const editSymptom = useCallback(
    async (id: string, data: UpdateSymptomPayload): Promise<boolean> => {
      const result = await dispatch(updateSymptomThunk({ id, data }));
      return updateSymptomThunk.fulfilled.match(result);
    },
    [dispatch]
  );

  const removeSymptom = useCallback(
    async (id: string): Promise<boolean> => {
      const result = await dispatch(deleteSymptomThunk(id));
      return deleteSymptomThunk.fulfilled.match(result);
    },
    [dispatch]
  );

  return {
    ...state,
    loadSymptoms,
    loadAnalytics,
    updateFilters,
    clearFilters,
    clearMessages,
    createSymptom,
    editSymptom,
    removeSymptom,
  };
};
