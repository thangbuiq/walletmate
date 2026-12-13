import { fetchWithRetry } from "@/lib/retry";
import type { ParsedExpense } from "@/lib/validations/parse";

const API_URL =
  typeof window === "undefined"
    ? (process.env.API_URL ??
      process.env.NEXT_PUBLIC_API_URL ??
      "http://localhost:8000")
    : (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000");

/**
 * Parse expense/income from text using the Python FastAPI backend.
 */
export async function parseText(
  text: string,
  language: "vi" | "en",
): Promise<ParsedExpense> {
  const res = await fetchWithRetry((signal) =>
    fetch(`${API_URL}/api/parse-text`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language }),
      signal,
    }),
  );

  if (!res.ok) {
    const error = await res.json();
    if (error.redirect) {
      throw new Error(
        JSON.stringify({ message: error.error, redirect: error.redirect }),
      );
    }
    throw new Error(error.error || "Failed to parse text");
  }

  return res.json() as Promise<ParsedExpense>;
}

/**
 * Parse expense/income from an image receipt using the Python FastAPI backend.
 */
export async function parseImage(file: File): Promise<ParsedExpense> {
  const formData = new FormData();
  formData.append("image", file);

  let res: Response;
  try {
    res = await fetchWithRetry((signal) =>
      fetch(`${API_URL}/api/parse-image`, {
        method: "POST",
        body: formData,
        signal,
      }),
    );
  } catch (err) {
    console.error("[parseImage] Fetch failed:", err);
    throw new Error(
      `Network error: ${err instanceof Error ? err.message : "Unknown error"}`,
    );
  }

  if (!res.ok) {
    // Try to parse error as JSON, fall back to text
    let errorMessage = `Request failed with status ${res.status}`;
    try {
      const error = await res.json();
      if (error.redirect) {
        throw new Error(
          JSON.stringify({ message: error.error, redirect: error.redirect }),
        );
      }
      errorMessage = error.error || errorMessage;
    } catch {
      // Response is not JSON - use status text
      errorMessage = `${res.status} ${res.statusText}`.trim() || errorMessage;
    }
    throw new Error(errorMessage);
  }

  return res.json() as Promise<ParsedExpense>;
}

/**
 * Parse transactions from a CSV/XLSX file using the Python FastAPI backend.
 */
export async function parseBatchFile(
  file: File,
  language: "vi" | "en",
): Promise<ParsedExpense[]> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(
    `${API_URL}/api/parse-batch?language=${encodeURIComponent(language)}`,
    {
      method: "POST",
      body: formData,
    },
  );

  if (!res.ok) {
    const error = await res.json();
    if (error.redirect) {
      throw new Error(
        JSON.stringify({ message: error.error, redirect: error.redirect }),
      );
    }
    throw new Error(error.error || "Failed to parse batch file");
  }

  const data = (await res.json()) as { transactions: ParsedExpense[] };
  return data.transactions;
}
