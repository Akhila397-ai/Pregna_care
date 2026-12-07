export const HttpResponse = {
  OK: 'Success',
  SERVER_ERROR: 'Something went wrong on our side. Please try again later.',
  CREATED: 'Created successfully',
  BAD_REQUEST: 'Invalid request. Please check the provided information.',
  UNAUTHORIZED: 'Please log in to continue.',
  FORBIDDEN: "You don't have permission to perform this action.",
  NOT_FOUND: 'The requested information could not be found.',

  // OTP
  OTP_SENT: 'A verification code has been sent to your email.',
  OTP_SEND_FAILED: 'Unable to send verification code. Please try again.',
  OTP_INVALID: 'Invalid verification code. Please check and try again.',
  OTP_VERIFIED: 'Verification successful.',
  OTP_RESENT: 'A new verification code has been sent.',
  OTP_NOT_FOUND: 'No pending verification request found. Please request a new code.',
  OTP_EXPIRED_OR_INVALID: 'The verification code has expired or is invalid. Please request a new code.',
  OTP_MAX_ATTEMPTS: 'Maximum attempts reached. Please request a new code.',

  // User Authentication & Management
  FIELDS_REQUIRED: 'Please fill in all required fields.',
  INVALID_NAME: 'Please enter a valid full name.',
  PASSWORD_RESET_SUCCESSFUL: 'Your password has been reset successfully.',
  INVALID_EMAIL: 'Please enter a valid email address.',
  FORGOT_PASSWORD_SENT: 'Password reset instructions have been sent to your email.',
  INVALID_CREDENTIALS: 'Email or password is incorrect.',
  EMAIL_ALREADY_EXISTS: 'An account with this email already exists.',
  USER_NOT_FOUND: 'No account found with these details.',
  REGISTER_SUCCESS: 'Account registered successfully. Please verify your email.',
  LOGIN_SUCCESS: 'Logged in successfully.',
  PROFILE_UPDATED: 'Profile updated successfully.',
  REFRESH_TOKEN_MISSING: 'Session expired. Please log in again.',
  REFRESH_TOKEN_INVALID: 'Session invalid. Please log in again.',
  REFRESH_TOKEN_FAILED: 'Unable to refresh session. Please log in again.',
  VERIFY_YOUR_ACCOUNT: 'Please verify your account to continue.',
  TOKEN_EXPIRED: 'Your session has expired. Please log in again.',
  USER_BLOCKED: 'Your account is currently inactive. Please contact support.',
  RESET_TOKEN_MISSING: 'Password reset link is invalid or missing.',
  INVALID_RESET_TOKEN: 'Password reset session is invalid.',
  RESET_EXPIRED: 'Password reset link has expired. Please request a new one.',
  USER_ALREADYEXIST: 'An account with this email already exists.',
  SUBSCRIPTION_REQUIRED: 'This feature is available with a Premium subscription.',

  // Admin Management
  ADMIN_NOT_FOUND: 'Admin account not found.',
  ADMIN_INACTIVE: 'Admin account is inactive.',
  USER_BLOCK_SUCCESS: 'User account has been blocked successfully.',
  USER_UNBLOCK_SUCCESS: 'User account has been unblocked successfully.',
  USER_DELETE_SUCCESS: 'User account has been removed successfully.',

  // Doctor Management
  DOCTOR_ALREADY_APPLIED: 'You have already submitted a doctor application and it is under review.',
  DOCTOR_APPLICATION_SENT: 'Your doctor application has been submitted and is awaiting review.',
  DOCTOR_NOT_FOUND: 'Doctor account could not be found.',
  DOCTOR_APPROVED: 'Doctor application approved successfully.',
  DOCTOR_REJECTED: 'Doctor application rejected.',
  DOCTOR_BLOCK_SUCCESS: 'Doctor account has been blocked successfully.',
  DOCTOR_UNBLOCK_SUCCESS: 'Doctor account has been unblocked successfully.',
  DOCTOR_DELETE_SUCCESS: 'Doctor application has been deleted successfully.',
  DOCTOR_PROFILE_NOT_FOUND: 'Doctor profile could not be found.',

  // Portal Mismatch Messages
  WRONG_PORTAL_USER: 'Access denied. This portal is for patients only. Please use the Doctor or Admin login page.',
  WRONG_PORTAL_DOCTOR: 'Access denied. This portal is for doctors only. Please use the Doctor Login page.',
  WRONG_PORTAL_ADMIN: 'Access denied. This portal is for administrators only.',

    // AI Assistant
  AI_CHAT_NOT_FOUND: 'This conversation could not be found.',
  AI_CHAT_DELETED: 'Conversation deleted successfully.',
  AI_UNAVAILABLE: 'The assistant is unavailable right now. Please try again shortly.',
  AI_MESSAGE_REQUIRED: 'Please type a message.',
  AI_MESSAGE_TOO_LONG: 'Your message is too long. Please keep it under 1000 characters.',

  // Symptoms Tracker
  SYMPTOM_NOT_FOUND: 'Symptom record could not be found.',
  SYMPTOM_CREATED: 'Symptom logged successfully.',
  SYMPTOM_UPDATED: 'Symptom entry updated successfully.',
  SYMPTOM_DELETED: 'Symptom entry deleted successfully.',

  // Medical Records
  MEDICAL_RECORD_NOT_FOUND: 'Medical record could not be found.',
  MEDICAL_RECORD_UPLOADED: 'Medical document uploaded successfully.',
  MEDICAL_RECORD_DELETED: 'Medical document deleted successfully.',
  MEDICAL_RECORD_ACCESS_DENIED: "You don't have permission to access this medical document.",
  MEDICAL_RECORD_FILE_MISSING: 'The stored document file could not be retrieved.',
} as const;