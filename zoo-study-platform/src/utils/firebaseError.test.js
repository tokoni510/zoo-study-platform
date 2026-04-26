import { getFriendlyError, isRetryable } from "./firebaseError";

describe("getFriendlyError", () => {
  it("returns a message for a known auth error code", () => {
    const error = { code: "auth/user-not-found" };
    expect(getFriendlyError(error)).toBe(
      "No account found with this email address."
    );
  });

  it("returns a message for a known auth/invalid-credential code", () => {
    const error = { code: "auth/invalid-credential" };
    expect(getFriendlyError(error)).toBe(
      "Incorrect email or password. Please try again."
    );
  });

  it("returns a message for permission-denied", () => {
    const error = { code: "permission-denied" };
    expect(getFriendlyError(error)).toBe(
      "You do not have permission to perform this action."
    );
  });

  it("returns a message for storage/unauthorized", () => {
    const error = { code: "storage/unauthorized" };
    expect(getFriendlyError(error)).toBe(
      "You do not have permission to access this file."
    );
  });

  it("detects network error by message when code is absent", () => {
    const error = { code: "", message: "failed to fetch resource" };
    expect(getFriendlyError(error)).toBe(
      "Network error. Please check your internet connection and try again."
    );
  });

  it("detects offline message keyword", () => {
    const error = { code: "", message: "You are offline" };
    expect(getFriendlyError(error)).toBe(
      "Network error. Please check your internet connection and try again."
    );
  });

  it("passes through short readable messages without a Firebase prefix", () => {
    const error = { code: "unknown-code", message: "Custom short message" };
    expect(getFriendlyError(error)).toBe("Custom short message");
  });

  it("falls back to generic message for Firebase internal messages", () => {
    const error = {
      code: "unknown-code",
      message: "Firebase: some long internal message (auth/...).",
    };
    expect(getFriendlyError(error)).toBe("Something went wrong. Please try again.");
  });

  it("handles null error gracefully", () => {
    expect(getFriendlyError(null)).toBe("An unexpected error occurred.");
  });

  it("handles undefined error gracefully", () => {
    expect(getFriendlyError(undefined)).toBe("An unexpected error occurred.");
  });
});

describe("isRetryable", () => {
  it("returns false for permission-denied", () => {
    expect(isRetryable({ code: "permission-denied" })).toBe(false);
  });

  it("returns false for auth/user-not-found", () => {
    expect(isRetryable({ code: "auth/user-not-found" })).toBe(false);
  });

  it("returns false for storage/unauthorized", () => {
    expect(isRetryable({ code: "storage/unauthorized" })).toBe(false);
  });

  it("returns false for unauthenticated", () => {
    expect(isRetryable({ code: "unauthenticated" })).toBe(false);
  });

  it("returns true for unavailable (network issue, safe to retry)", () => {
    expect(isRetryable({ code: "unavailable" })).toBe(true);
  });

  it("returns true for deadline-exceeded", () => {
    expect(isRetryable({ code: "deadline-exceeded" })).toBe(true);
  });

  it("returns true for an unknown code", () => {
    expect(isRetryable({ code: "internal" })).toBe(true);
  });

  it("returns true when error has no code", () => {
    expect(isRetryable({})).toBe(true);
  });

  it("returns true for null error", () => {
    expect(isRetryable(null)).toBe(true);
  });
});
