import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import {
  clearTestMessages,
  createTestThunk,
  deleteTestThunk,
  fetchAssignedPatientsThunk,
  fetchTestsThunk,
  resetTestFilters,
  setTestFilters,
  updateTestStatusThunk,
  updateTestThunk,
  uploadTestReportThunk,
} from '../store/testRecord.slice';
import type {
  CreateTestPayload,
  TestFilterParams,
  UpdateTestPayload,
  UpdateTestStatusPayload,
} from '../types/testRecord.types';

export const useTestRecords = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.tests);

  const loadAssignedPatients = useCallback(
    () => dispatch(fetchAssignedPatientsThunk()),
    [dispatch]
  );

  const loadTests = useCallback(
    (filters: TestFilterParams) => dispatch(fetchTestsThunk(filters)),
    [dispatch]
  );

  const updateFilters = useCallback(
    (partial: Partial<TestFilterParams>) => dispatch(setTestFilters(partial)),
    [dispatch]
  );

  const clearFilters = useCallback(
    () => dispatch(resetTestFilters()),
    [dispatch]
  );

  const clearMessages = useCallback(
    () => dispatch(clearTestMessages()),
    [dispatch]
  );

  const createTest = useCallback(
    async (payload: CreateTestPayload): Promise<boolean> => {
      const result = await dispatch(createTestThunk(payload));
      return createTestThunk.fulfilled.match(result);
    },
    [dispatch]
  );

  const updateTest = useCallback(
    async (testId: string, data: UpdateTestPayload): Promise<boolean> => {
      const result = await dispatch(updateTestThunk({ testId, data }));
      return updateTestThunk.fulfilled.match(result);
    },
    [dispatch]
  );

  const updateTestStatus = useCallback(
    async (testId: string, data: UpdateTestStatusPayload): Promise<boolean> => {
      const result = await dispatch(updateTestStatusThunk({ testId, data }));
      return updateTestStatusThunk.fulfilled.match(result);
    },
    [dispatch]
  );

  const uploadReport = useCallback(
    async (testId: string, file: File): Promise<boolean> => {
      const result = await dispatch(uploadTestReportThunk({ testId, file }));
      return uploadTestReportThunk.fulfilled.match(result);
    },
    [dispatch]
  );

  const removeTest = useCallback(
    async (testId: string): Promise<boolean> => {
      const result = await dispatch(deleteTestThunk(testId));
      return deleteTestThunk.fulfilled.match(result);
    },
    [dispatch]
  );

  return {
    ...state,
    loadAssignedPatients,
    loadTests,
    updateFilters,
    clearFilters,
    clearMessages,
    createTest,
    updateTest,
    updateTestStatus,
    uploadReport,
    removeTest,
  };
};
