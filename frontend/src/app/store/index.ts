import { configureStore, Middleware } from '@reduxjs/toolkit';
import authReducer from './slices/auth.slice';
import adminReducer from './slices/admin.slice';
import doctorReducer from '@/features/doctor/store/doctor.slice';
import subscriptionReducer  from '@/features/subscription/store/subscription.slice'
import scheduleReducer from '@/features/schedule/store/schedule.slice'
import aiReducer from '@features/ai/store/ai.slice';
import symptomReducer from '@/features/symptoms/store/symptom.slice';
import medicalRecordReducer from '@/features/medicalRecords/store/medicalRecord.slice';
import testRecordReducer from '@/features/tests/store/testRecord.slice';
import careReducer from '@/features/care/store/care.slice';

const traceMiddleware: Middleware = () => (next) => (action: unknown) => {
  if (import.meta.env.DEV && typeof action === 'object' && action !== null && 'type' in action) {
    const act = action as { type: string };
    if (
      typeof act.type === 'string' &&
      (act.type.includes('doctor/getMyStatus') || act.type.includes('doctor/getMyDashboard'))
    ) {
      console.group(`[Redux] ${act.type}`);
      console.trace();
      console.groupEnd();
    }
  }
  return next(action);
};

export const store = configureStore({
  reducer: {
    auth: authReducer,
    admin: adminReducer,
    doctor: doctorReducer,
    subscription: subscriptionReducer,
    schedule: scheduleReducer,
    ai: aiReducer,
    symptoms: symptomReducer,
    medicalRecords: medicalRecordReducer,
    tests: testRecordReducer,
    care: careReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(import.meta.env.DEV ? [traceMiddleware] : []),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
