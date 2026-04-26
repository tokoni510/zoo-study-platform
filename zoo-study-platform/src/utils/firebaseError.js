const ERROR_MESSAGES = {
  // Auth
  'auth/user-not-found': 'No account found with this email address.',
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/invalid-credential': 'Incorrect email or password. Please try again.',
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/too-many-requests': 'Too many failed attempts. Please wait a few minutes and try again.',
  'auth/user-disabled': 'This account has been disabled. Please contact support.',
  'auth/requires-recent-login': 'Please log out and log back in before making this change.',
  'auth/network-request-failed': 'Network error. Please check your internet connection.',
  'auth/popup-closed-by-user': 'Sign-in was cancelled.',
  // Firestore
  'permission-denied': 'You do not have permission to perform this action.',
  'not-found': 'The requested data could not be found.',
  'already-exists': 'This item already exists.',
  'resource-exhausted': 'Too many requests. Please try again in a moment.',
  'unavailable': 'Service temporarily unavailable. Please try again.',
  'deadline-exceeded': 'Request timed out. Please check your connection and try again.',
  'cancelled': 'Operation was cancelled.',
  'unauthenticated': 'You must be logged in to perform this action.',
  // Storage
  'storage/unauthorized': 'You do not have permission to access this file.',
  'storage/object-not-found': 'File not found. It may have been deleted.',
  'storage/quota-exceeded': 'Storage limit reached. Please contact support.',
  'storage/retry-limit-exceeded': 'Upload failed after multiple attempts. Please try again.',
  'storage/invalid-checksum': 'File upload failed due to a data error. Please try again.',
  'storage/canceled': 'Upload was cancelled.',
};

const NON_RETRYABLE_CODES = [
  'permission-denied',
  'unauthenticated',
  'not-found',
  'already-exists',
  'invalid-argument',
  'auth/user-not-found',
  'auth/wrong-password',
  'auth/invalid-credential',
  'auth/email-already-in-use',
  'auth/weak-password',
  'auth/invalid-email',
  'auth/user-disabled',
  'auth/requires-recent-login',
  'storage/unauthorized',
  'storage/object-not-found',
];

export const getFriendlyError = (error) => {
  if (!error) return 'An unexpected error occurred.';

  const code = error.code || '';

  if (ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];

  if (
    error.message?.toLowerCase().includes('network') ||
    error.message?.toLowerCase().includes('offline') ||
    error.message?.toLowerCase().includes('failed to fetch')
  ) {
    return 'Network error. Please check your internet connection and try again.';
  }

  // Return the raw message only if it looks user-readable
  if (error.message && error.message.length < 120 && !error.message.includes('Firebase:')) {
    return error.message;
  }

  return 'Something went wrong. Please try again.';
};

export const isRetryable = (error) => {
  const code = error?.code || '';
  return !NON_RETRYABLE_CODES.some((c) => code === c || code.startsWith(c));
};
