import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { subscriptionApi } from "../api/subscription.api";
import { logout } from "@/app/store/slices/auth.slice";
import type { AppAxiosError } from "@/shared/api/axiosInstance";
import { CheckoutResponse,MySubscription, Subscription, SubscriptionPlan, VerifyPaymentPayload } from "../types/subscription.types";

interface SubscriptionState {
    plans: SubscriptionPlan[];
    subscription: Subscription | null;
    isPremium: boolean;
    statusLoaded: boolean;
    loading: boolean;
    paying: boolean;
    error: string | null;
}

const initialState: SubscriptionState = {
    plans: [],
    subscription: null,
    isPremium: false,
    statusLoaded: false,
    loading: false,
    paying: false,
    error: null
}

const errorMessage = (error: unknown, fallback: string): string => 
    (error as AppAxiosError).userFriendlyMessage || fallback;

//Thunks

export const fetchPlansThunk = createAsyncThunk<SubscriptionPlan[], void, { rejectValue: string}>(
    "subscription/fetchPlans",
    async (_, { rejectWithValue }) => {
        try {
            return await subscriptionApi.getPlans()
        } catch (error: unknown) {
            return rejectWithValue(errorMessage(error,"Failed to load plans"))
        }
    }
)
export const fetchMySubscriptionThunk = createAsyncThunk<MySubscription, void, {rejectValue: string}>(
    "subscription/fetchMine",
    async(_, {  rejectWithValue}) => {
        try {
            return await subscriptionApi.getMySubscription();
        } catch (error: unknown) {
            return rejectWithValue(errorMessage(error, "failed to load your subscription"))
        }
    }
)

export const createCheckoutThunk = createAsyncThunk<CheckoutResponse, string, { rejectValue: string}> (
    'subscription/createCheckout',
    async (planId, {rejectWithValue}) => {
        try {
            return await subscriptionApi.createCheckout(planId)
        } catch (error: unknown) {
            return rejectWithValue(errorMessage(error, "could not start the payment"))
        }
    }
)

export const verifyPaymentThunk = createAsyncThunk<MySubscription, VerifyPaymentPayload, { rejectValue: string}>(
    'subscription/verifyPayment',
    async (payload, {rejectWithValue}) => {
        try {
            return await subscriptionApi.verifyPayment(payload)
        } catch (error: unknown) {
            return rejectWithValue(errorMessage(error, "Payment verification failed"))
        }
    }
)


// __slice__

const subscriptionSlice = createSlice({
    name: 'subscription',
    initialState,
    reducers: {
        clearSubscriptionError: (state) => {
            state.error = null;
        },
        setSubscriptionError: (state, action: PayloadAction<string>) => {
            state.error = action.payload;
        },
        markSubscriptionExpired: (state) => {
            state.isPremium = false;
            state.subscription = null;
            state.statusLoaded = true;
        },
    },
      extraReducers: (builder) => {
    builder
      // Reset everything when the user logs out or the session expires
      .addCase(logout, () => initialState)

      .addCase(fetchPlansThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPlansThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.plans = action.payload;
      })
      .addCase(fetchPlansThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Failed to load plans.';
      })

      .addCase(fetchMySubscriptionThunk.fulfilled, (state, action) => {
        state.statusLoaded = true;
        state.isPremium = action.payload.isPremium;
        state.subscription = action.payload.subscription;
      })
      .addCase(fetchMySubscriptionThunk.rejected, (state) => {
        state.statusLoaded = true; // avoid retry loops; treated as free until it succeeds
      })

      .addCase(createCheckoutThunk.pending, (state) => {
        state.paying = true;
        state.error = null;
      })
      .addCase(createCheckoutThunk.fulfilled, (state) => {
        state.paying = false;
      })
      .addCase(createCheckoutThunk.rejected, (state, action) => {
        state.paying = false;
        state.error = action.payload ?? 'Could not start the payment.';
      })

      .addCase(verifyPaymentThunk.pending, (state) => {
        state.paying = true;
        state.error = null;
      })
      .addCase(verifyPaymentThunk.fulfilled, (state, action) => {
        state.paying = false;
        state.statusLoaded = true;
        state.isPremium = action.payload.isPremium;
        state.subscription = action.payload.subscription;
      })
      .addCase(verifyPaymentThunk.rejected, (state, action) => {
        state.paying = false;
        state.error = action.payload ?? 'Payment verification failed.';
      });
  },
})

export const {clearSubscriptionError, setSubscriptionError, markSubscriptionExpired} = subscriptionSlice.actions;

export default subscriptionSlice.reducer;