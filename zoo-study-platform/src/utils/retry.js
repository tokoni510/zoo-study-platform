import { isRetryable } from './firebaseError';

/**
 * Retries an async function up to maxAttempts times with exponential backoff.
 * Immediately throws on non-retryable errors (permission denied, not found, etc.)
 */
export const withRetry = async (fn, maxAttempts = 3, baseDelayMs = 800) => {
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (!isRetryable(error)) {
        throw error;
      }

      if (attempt < maxAttempts) {
        const delay = baseDelayMs * attempt;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
};
