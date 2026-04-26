import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ErrorBoundary from "./ErrorBoundary";

// Suppress the React error boundary console.error output during tests
beforeAll(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
});
afterAll(() => {
  console.error.mockRestore();
});

const NormalChild = () => <div>Everything is fine</div>;

const ThrowingChild = ({ shouldThrow }) => {
  if (shouldThrow) throw new Error("Test error from child");
  return <div>No error</div>;
};

describe("ErrorBoundary", () => {
  it("renders children when there is no error", () => {
    render(
      <ErrorBoundary>
        <NormalChild />
      </ErrorBoundary>
    );
    expect(screen.getByText("Everything is fine")).toBeInTheDocument();
  });

  it("renders the error UI when a child throws", () => {
    render(
      <ErrorBoundary>
        <ThrowingChild shouldThrow />
      </ErrorBoundary>
    );
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /go to dashboard/i })).toBeInTheDocument();
  });

  it("does not render children when an error has been caught", () => {
    render(
      <ErrorBoundary>
        <ThrowingChild shouldThrow />
      </ErrorBoundary>
    );
    expect(screen.queryByText("No error")).not.toBeInTheDocument();
  });

  it("resets error state and re-renders children when Try Again is clicked", () => {
    // Wrap in a parent that can swap the child without re-mounting the boundary
    const TestWrapper = ({ fail }) => (
      <ErrorBoundary>
        {fail ? <ThrowingChild shouldThrow /> : <span>Safe content</span>}
      </ErrorBoundary>
    );

    const { rerender } = render(<TestWrapper fail />);
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();

    // Switch to safe child BEFORE clicking reset so the boundary doesn't
    // immediately catch a new error on the reset re-render
    rerender(<TestWrapper fail={false} />);

    fireEvent.click(screen.getByRole("button", { name: /try again/i }));

    expect(screen.getByText("Safe content")).toBeInTheDocument();
    expect(screen.queryByText("Something went wrong")).not.toBeInTheDocument();
  });
});
