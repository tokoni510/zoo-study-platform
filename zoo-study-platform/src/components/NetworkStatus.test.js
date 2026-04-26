import React from "react";
import { render, screen, act } from "@testing-library/react";
import NetworkStatus from "./NetworkStatus";

// Helper: fire a browser online/offline event
const goOffline = () =>
  act(() => {
    Object.defineProperty(navigator, "onLine", { writable: true, value: false });
    window.dispatchEvent(new Event("offline"));
  });

const goOnline = () =>
  act(() => {
    Object.defineProperty(navigator, "onLine", { writable: true, value: true });
    window.dispatchEvent(new Event("online"));
  });

beforeEach(() => {
  // Default: start online
  Object.defineProperty(navigator, "onLine", { writable: true, value: true });
});

describe("NetworkStatus", () => {
  it("renders nothing when the browser is online", () => {
    const { container } = render(<NetworkStatus />);
    expect(container.firstChild).toBeNull();
  });

  it("shows the offline banner when the offline event fires", () => {
    render(<NetworkStatus />);
    goOffline();
    expect(
      screen.getByText(/no internet connection/i)
    ).toBeInTheDocument();
  });

  it("shows the reconnected banner when coming back online", () => {
    render(<NetworkStatus />);
    goOffline();
    goOnline();
    expect(screen.getByText(/back online/i)).toBeInTheDocument();
  });

  it("hides the reconnected banner after 3 seconds", () => {
    jest.useFakeTimers();

    render(<NetworkStatus />);
    goOffline();
    goOnline();

    expect(screen.getByText(/back online/i)).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(3000);
    });

    expect(screen.queryByText(/back online/i)).not.toBeInTheDocument();

    jest.useRealTimers();
  });

  it("removes offline banner when back online", () => {
    render(<NetworkStatus />);
    goOffline();
    expect(screen.getByText(/no internet connection/i)).toBeInTheDocument();
    goOnline();
    expect(screen.queryByText(/no internet connection/i)).not.toBeInTheDocument();
  });

  it("cleans up event listeners on unmount", () => {
    const removeEventListenerSpy = jest.spyOn(window, "removeEventListener");
    const { unmount } = render(<NetworkStatus />);
    unmount();
    expect(removeEventListenerSpy).toHaveBeenCalledWith("online", expect.any(Function));
    expect(removeEventListenerSpy).toHaveBeenCalledWith("offline", expect.any(Function));
    removeEventListenerSpy.mockRestore();
  });
});
