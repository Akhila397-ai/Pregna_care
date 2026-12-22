import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authApi } from '@/features/auth/api/auth.api';
import {
  RegisterRequest,
  LoginRequest,
  VerifyOTPRequest,
  ForgotPasswordRequest,
  UserAuthResponse,
  SetOnboardingRequest,
  UpdateProfileRequest,
} from '@/features/auth/types/auth.types';




interface AuthState {
  user: UserAuthResponse | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  otpSent: boolean;
  pendingEmail: string | null;
  otpPurpose: string | null;
  resetToken: string | null;
  initialized: boolean;
}

const initialState: AuthState = {
  user: null,
  token: sessionStorage.getItem('accessToken'),
  loading: false,
  resetToken: null,
  error: null,
  otpSent: false,
  pendingEmail: null,
  otpPurpose: null,
  initialized: false,
};
type UnknownRecord = Record<string, unknown>;

const isRecord = (value:unknown): value is UnknownRecord => {
  return typeof value === 'object' && value !== null;
}

export const getAuthErrorMessage = (
  error: unknown,
  fallback: string
): string => {
  if(!isRecord(error)){
    return fallback
  }

  const response = isRecord(error.response)
  ?error.response
  : undefined

  const responseData  = 
  response && isRecord(response.data)
  ? response.data
  : undefined

  const candidates = [
    error.userFriendlyMessage,
    responseData?.message,
    responseData?.error
  ];

  return(
    candidates.find(
      (value): value is string => 
        typeof value === 'string' && value.trim().length > 0
    ) ?? fallback
  )
}

// ── Thunks ────────────────────────────────────

export const registerThunk = createAsyncThunk(
  'auth/register',
  async (data: RegisterRequest, { rejectWithValue }) => {
    try {
      const res = await authApi.register(data);
      return { ...res, email: data.email };
    } catch (error: unknown) {
      return rejectWithValue(
        getAuthErrorMessage(
          error,
          'Registration failed. Please check your details.'
        )
      );
    }
  }
);

export const verifyOTPThunk = createAsyncThunk(
  'auth/verifyOTP',
  async (data: VerifyOTPRequest, { rejectWithValue }) => {
    try {
      return await authApi.verifyOTP(data);
    } catch (error: unknown) {
      return rejectWithValue(
       getAuthErrorMessage(
        error,
       'Verification failed. Please check the code.'
       )
      );
    }
  }
);

export const loginThunk = createAsyncThunk(
  'auth/login',
  async (data: LoginRequest, { rejectWithValue }) => {
    try {
      return await authApi.login(data);
    } catch (error: unknown) {
      return rejectWithValue(
       getAuthErrorMessage(
        error,
         'Email or password is incorrect.'
       )
      );
    }
  }
);

export const googleLoginThunk = createAsyncThunk(
  'auth/googleLogin',
  async (idToken: string, { rejectWithValue}) => {
    try {
      return await authApi.googleLogin(idToken);
    } catch (error:unknown) {
      return rejectWithValue(
        getAuthErrorMessage(
          error,
          'Google login failed, Please try again'
        )
      )
      
    }
  }

)

export const forgotPasswordThunk = createAsyncThunk(
  'auth/forgotPassword',
  async (data: ForgotPasswordRequest, { rejectWithValue }) => {
    try {
      const res = await authApi.forgotPassword(data);
      return { ...res, email: data.email };
    } catch (error: unknown) {
      return rejectWithValue(
        getAuthErrorMessage(
          error,
        'Failed to send reset code. Please try again.'
        )
      );
    }
  }
);

export const resetPasswordThunk = createAsyncThunk(
  'auth/resetPassword',
  async (
    data: {
      newPassword: string;
      resetToken: string;
    },
    { rejectWithValue }
  ) => {
    try {
      return await authApi.resetPassword(data.newPassword, data.resetToken);
    } catch (error: unknown) {
      return rejectWithValue(
       getAuthErrorMessage(
        error,
        'Password reset failed. Please try again.'
       )
      );
    }
  }
);

export const resendOTPThunk = createAsyncThunk(
  'auth/resendOTP',
  async (data: { email: string; purpose: string }, { rejectWithValue }) => {
    try {
      return await authApi.resendOTP(data);
    } catch (error: unknown) {
      return rejectWithValue(
       getAuthErrorMessage(
        error,
        'Failed to resend verification code.'
       )
      );
    }
  }
);

export const refreshTokenThunk = createAsyncThunk('auth/refreshToken', async (_, { rejectWithValue }) => {
  try {
    return await authApi.refreshToken();
  } catch (error: unknown) {
    return rejectWithValue(
      getAuthErrorMessage(
        error,
      'Session expired. Please log in again.'
      )
    );
  }
});

export const setOnboardingThunk = createAsyncThunk(
  'auth/setOnboarding',
  async (data: SetOnboardingRequest, { rejectWithValue }) => {
    try {
      await authApi.setOnboarding(data);
      return data.onboardingType;
    } catch (error: unknown) {
      return rejectWithValue(
       getAuthErrorMessage(
        error,
        'Failed to update onboarding journey.'
       )
      );
    }
  }
);

export const getMeThunk = createAsyncThunk('auth/getMe', async (_, { rejectWithValue }) => {
  try {
    const result = await authApi.getMe();
    return result;
  } catch (error: unknown) {
    return rejectWithValue(
     getAuthErrorMessage(
      error,
      'Session expired.'
     )
    );
  }
});

export const updateProfileThunk = createAsyncThunk(
  'auth/updateProfile',
  async (data: UpdateProfileRequest, { rejectWithValue }) => {
    try {
      return await authApi.updateProfile(data);
    } catch (error: unknown) {
      return rejectWithValue(
        getAuthErrorMessage(error, 'Failed to update profile details.')
      );
    }
  }
);

// ── Slice ─────────────────────────────────────
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.pendingEmail = null;
      state.otpPurpose = null;
      state.initialized = true;
      sessionStorage.removeItem('accessToken');
    },
    clearError: (state) => {
      state.error = null;
    },
    setInitialized: (state) => {
      state.initialized = true;
    },
  },
  extraReducers: (builder) => {
    // ── Register ──────────────────────────────
    builder
      .addCase(registerThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.otpSent = true;
        state.pendingEmail = action.payload.email;
        state.otpPurpose = 'signup';
      })
      .addCase(registerThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // ── Verify OTP ────────────────────────────
    builder
      .addCase(verifyOTPThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyOTPThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.otpSent = false;

        if (state.otpPurpose === 'signup') {
          state.user = action.payload.user;
          state.token = action.payload.token;
          sessionStorage.setItem('accessToken',action.payload.token);
          state.pendingEmail = null;
          state.otpPurpose = null;
        }

        if (state.otpPurpose === 'forgot_password') {
          state.resetToken = action.payload.token;
        }
      })
      .addCase(verifyOTPThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // ── Login ─────────────────────────────────
    builder
      .addCase(loginThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.initialized = true;
        sessionStorage.setItem('accessToken', action.payload.token);
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
    //__ Google Login ______________

    builder
    .addCase(googleLoginThunk.pending,(state) => {
      state.loading = true;
      state.error = null
    })
    .addCase(googleLoginThunk.fulfilled,(state,action) => {
      state.loading = false;
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.initialized = true;

      sessionStorage.setItem('accessToken',action.payload.token)
    })
    .addCase(googleLoginThunk.rejected,(state,action) => {
      state.loading = false;
      state.error = action.payload as string;
    })
    // ── Forgot Password ───────────────────────
    builder
      .addCase(forgotPasswordThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(forgotPasswordThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.otpSent = true;
        state.pendingEmail = action.payload.email;
        state.otpPurpose = 'forgot_password';
      })
      .addCase(forgotPasswordThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // ── Reset Password ────────────────────────
    builder
      .addCase(resetPasswordThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(resetPasswordThunk.fulfilled, (state) => {
        state.loading = false;
        state.pendingEmail = null;
        state.otpPurpose = null;
      })
      .addCase(resetPasswordThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // ── Resend OTP ────────────────────────────
    builder
      .addCase(resendOTPThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(resendOTPThunk.fulfilled, (state) => {
        state.loading = false;
        state.otpSent = true;
      })
      .addCase(resendOTPThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // ── Refresh Token ─────────────────────────
    builder
      .addCase(refreshTokenThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(refreshTokenThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.initialized = true;
        sessionStorage.setItem('accessToken', action.payload.token);
      })
      .addCase(refreshTokenThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.user = null;
        state.token = null;
        state.initialized = true;
        sessionStorage.removeItem('accessToken');
      });

    // ── Set Onboarding ────────────────────────
    builder
      .addCase(setOnboardingThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(setOnboardingThunk.fulfilled, (state, action) => {
        state.loading = false;
        if (state.user) {
          state.user.isOnboarded = true;
          state.user.onboardingType = action.payload;
        }
      })
      .addCase(setOnboardingThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // ── Get Me ────────────────────────────────
    builder
      .addCase(getMeThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(getMeThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.initialized = true;
      })
      .addCase(getMeThunk.rejected, (state) => {
        state.loading = false;
        state.user = null;
        state.token = null;
        sessionStorage.removeItem('accessToken');
      });

    // ── Update Profile ────────────────────────
    builder
      .addCase(updateProfileThunk.fulfilled, (state, action) => {
        state.user = action.payload.user;
      });
  },
});

export const { logout, clearError, setInitialized } = authSlice.actions;
export default authSlice.reducer;
