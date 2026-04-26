// Tests for the pure helper functions exported from groupFiles.js.
// No Firebase connection needed — these are synchronous utility functions.

jest.mock("../firebase", () => ({ storage: {}, db: {} }));
jest.mock("firebase/storage", () => ({}));
jest.mock("firebase/firestore", () => ({}));
jest.mock("../utils/analytics", () => ({
  trackFileUploaded: jest.fn(),
  trackFileDownloaded: jest.fn(),
  trackFileRated: jest.fn(),
}));

import { validateFile, formatFileSize, getFileTypeIcon } from "./groupFiles";

// Helper: build a minimal File-like object
const makeFile = (name, size, type) => ({ name, size, type });

describe("validateFile", () => {
  it("rejects a null file", () => {
    const result = validateFile(null);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/no file/i);
  });

  it("rejects a file that exceeds 10 MB", () => {
    const big = makeFile("huge.pdf", 11 * 1024 * 1024, "application/pdf");
    const result = validateFile(big);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/too large/i);
    expect(result.error).toMatch(/10MB/);
  });

  it("rejects a disallowed extension (.exe)", () => {
    const exe = makeFile("virus.exe", 1024, "application/octet-stream");
    const result = validateFile(exe);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/not allowed/i);
  });

  it("rejects a disallowed extension (.zip)", () => {
    const zip = makeFile("archive.zip", 2048, "application/zip");
    const result = validateFile(zip);
    expect(result.valid).toBe(false);
  });

  it("accepts a valid PDF within size limit", () => {
    const pdf = makeFile("notes.pdf", 500 * 1024, "application/pdf");
    const result = validateFile(pdf);
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it("accepts a valid JPEG image", () => {
    const img = makeFile("photo.jpg", 200 * 1024, "image/jpeg");
    expect(validateFile(img).valid).toBe(true);
  });

  it("accepts a valid .txt file", () => {
    const txt = makeFile("readme.txt", 1024, "text/plain");
    expect(validateFile(txt).valid).toBe(true);
  });

  it("accepts a valid .docx file", () => {
    const docx = makeFile(
      "essay.docx",
      100 * 1024,
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    expect(validateFile(docx).valid).toBe(true);
  });

  it("accepts a file exactly at the 10 MB limit", () => {
    const exact = makeFile("exactly10mb.pdf", 10 * 1024 * 1024, "application/pdf");
    expect(validateFile(exact).valid).toBe(true);
  });
});

describe("formatFileSize", () => {
  it("returns '0 B' for zero bytes", () => {
    expect(formatFileSize(0)).toBe("0 B");
  });

  it("returns '0 B' for null / undefined", () => {
    expect(formatFileSize(null)).toBe("0 B");
    expect(formatFileSize(undefined)).toBe("0 B");
  });

  it("formats bytes when under 1 KB", () => {
    expect(formatFileSize(512)).toBe("512 B");
  });

  it("formats kilobytes", () => {
    expect(formatFileSize(2048)).toBe("2.0 KB");
  });

  it("formats megabytes", () => {
    expect(formatFileSize(5 * 1024 * 1024)).toBe("5.0 MB");
  });

  it("formats megabytes with one decimal place", () => {
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe("1.5 MB");
  });
});

describe("getFileTypeIcon", () => {
  it("returns 📕 for PDF", () => {
    expect(getFileTypeIcon("report.pdf")).toBe("📕");
  });

  it("returns 📘 for .doc", () => {
    expect(getFileTypeIcon("essay.doc")).toBe("📘");
  });

  it("returns 📘 for .docx", () => {
    expect(getFileTypeIcon("essay.docx")).toBe("📘");
  });

  it("returns 🖼️ for .jpg", () => {
    expect(getFileTypeIcon("photo.jpg")).toBe("🖼️");
  });

  it("returns 🖼️ for .png", () => {
    expect(getFileTypeIcon("image.png")).toBe("🖼️");
  });

  it("returns 📝 for .txt", () => {
    expect(getFileTypeIcon("notes.txt")).toBe("📝");
  });

  it("returns 📄 for an unknown extension", () => {
    expect(getFileTypeIcon("data.csv")).toBe("📄");
  });

  it("returns 📄 for a file with no extension", () => {
    expect(getFileTypeIcon("Makefile")).toBe("📄");
  });
});
