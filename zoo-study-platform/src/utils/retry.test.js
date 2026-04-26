import { withRetry } from "./retry";

// Use 0ms base delay so tests don't wait for backoff timers
const NO_DELAY = 0;

describe("withRetry", () => {
  it("resolves immediately when the function succeeds on the first attempt", async () => {
    const fn = jest.fn().mockResolvedValue("ok");
    const result = await withRetry(fn, 3, NO_DELAY);
    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("retries on a retryable error and returns the eventual success", async () => {
    const retryableError = { code: "unavailable", message: "Service unavailable" };
    const fn = jest
      .fn()
      .mockRejectedValueOnce(retryableError)
      .mockRejectedValueOnce(retryableError)
      .mockResolvedValue("recovered");

    const result = await withRetry(fn, 3, NO_DELAY);
    expect(result).toBe("recovered");
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("throws immediately on a non-retryable error without retrying", async () => {
    const nonRetryableError = { code: "permission-denied", message: "Access denied" };
    const fn = jest.fn().mockRejectedValue(nonRetryableError);

    await expect(withRetry(fn, 3, NO_DELAY)).rejects.toEqual(nonRetryableError);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("throws after exhausting all attempts for a persistent retryable error", async () => {
    const retryableError = { code: "unavailable", message: "Down" };
    const fn = jest.fn().mockRejectedValue(retryableError);

    await expect(withRetry(fn, 3, NO_DELAY)).rejects.toEqual(retryableError);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("respects the maxAttempts parameter", async () => {
    const error = { code: "unavailable" };
    const fn = jest.fn().mockRejectedValue(error);

    await expect(withRetry(fn, 5, NO_DELAY)).rejects.toEqual(error);
    expect(fn).toHaveBeenCalledTimes(5);
  });

  it("resolves on the last allowed attempt", async () => {
    const error = { code: "unavailable" };
    const fn = jest
      .fn()
      .mockRejectedValueOnce(error)
      .mockRejectedValueOnce(error)
      .mockResolvedValue("last-chance");

    const result = await withRetry(fn, 3, NO_DELAY);
    expect(result).toBe("last-chance");
  });
});
