import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import {
  clearMedicalRecordMessages,
  deleteMedicalRecordThunk,
  fetchMedicalRecordsThunk,
  resetMedicalRecordFilters,
  setMedicalRecordFilters,
  uploadMedicalRecordThunk,
} from '../store/medicalRecord.slice';
import type {
  MedicalRecordFilterParams,
  UploadMedicalRecordPayload,
} from '../types/medicalRecord.types';

export const useMedicalRecords = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.medicalRecords);

  const loadRecords = useCallback(
    (filters: MedicalRecordFilterParams) =>
      dispatch(fetchMedicalRecordsThunk(filters)),
    [dispatch]
  );

  const updateFilters = useCallback(
    (partial: Partial<MedicalRecordFilterParams>) =>
      dispatch(setMedicalRecordFilters(partial)),
    [dispatch]
  );

  const clearFilters = useCallback(
    () => dispatch(resetMedicalRecordFilters()),
    [dispatch]
  );

  const clearMessages = useCallback(
    () => dispatch(clearMedicalRecordMessages()),
    [dispatch]
  );

  const uploadRecord = useCallback(
    async (payload: UploadMedicalRecordPayload): Promise<boolean> => {
      const result = await dispatch(uploadMedicalRecordThunk(payload));
      return uploadMedicalRecordThunk.fulfilled.match(result);
    },
    [dispatch]
  );

  const removeRecord = useCallback(
    async (id: string): Promise<boolean> => {
      const result = await dispatch(deleteMedicalRecordThunk(id));
      return deleteMedicalRecordThunk.fulfilled.match(result);
    },
    [dispatch]
  );

  return {
    ...state,
    loadRecords,
    updateFilters,
    clearFilters,
    clearMessages,
    uploadRecord,
    removeRecord,
  };
};
