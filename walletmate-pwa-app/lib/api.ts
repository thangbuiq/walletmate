import { fetchWithRetry } from "@/lib/retry";
import {
  parseResultSchema,
  type ParsedExpense,
  type ParseResult,
} from "@/lib/validations/parse";

const API_URL =
  typeof window === "undefined"
    ? (process.env.API_URL ??
      process.env.NEXT_PUBLIC_API_URL ??
      "http://localhost:8000")
    : (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000");

/**
 * An error answered by the API. `code` says what went wrong
 * (e.g. "not_transaction_text") so the UI can show its own translated text.
 */
/** Longest note smart input accepts; keep equal to MAX_TEXT_LENGTH in the API. */
export const MAX_NOTE_LENGTH = 500;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly redirect?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** The user's local date, so "today" / "hôm qua" follow their clock. */
function localToday(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

async function toApiError(res: Response, fallback: string): Promise<ApiError> {
  try {
    const body = (await res.json()) as {
      error?: string;
      code?: string;
      redirect?: string;
    };
    return new ApiError(
      body.error || fallback,
      res.status,
      body.code,
      body.redirect,
    );
  } catch {
    // Not JSON (e.g. a proxy error page).
    const text = `${res.status} ${res.statusText}`.trim();
    return new ApiError(text || fallback, res.status);
  }
}

async function readResult(res: Response, fallback: string) {
  if (!res.ok) throw await toApiError(res, fallback);
  return parseResultSchema.parse(await res.json());
}

/**
 * Ping the API so a sleeping serverless instance starts. Resolves true once it
 * answers; false on any error or after `timeoutMs`. Never throws.
 */
export async function wakeApi(timeoutMs = 5_000): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}/api/health`, {
      cache: "no-store",
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Longest a batch file may take: files are parsed in parallel chunks. */
const BATCH_TIMEOUT_MS = 90_000;

/**
 * Parse one or more transactions from a typed note ("cafe 30k, grab 45k").
 * `source` is "rules" when the AI was unavailable and the API's fallback answered.
 */
export async function parseText(
  text: string,
  language: "vi" | "en",
): Promise<ParseResult> {
  const res = await fetchWithRetry((signal) =>
    fetch(`${API_URL}/api/parse-text`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // The API rejects longer notes; never send more than it accepts.
        text: text.slice(0, MAX_NOTE_LENGTH),
        language,
        today: localToday(),
      }),
      signal,
    }),
  );
  return readResult(res, "Failed to parse text");
}

/**
 * Parse the transaction shown on a receipt, bill or payment screenshot.
 */
export async function parseImage(
  file: File,
  language: "vi" | "en",
): Promise<ParsedExpense[]> {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("language", language);
  formData.append("today", localToday());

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

  const result = await readResult(res, "Failed to parse image");
  return result.transactions;
}

/**
 * Parse transactions from a CSV/XLSX/PDF file or an image of a list.
 */
export async function parseBatchFile(
  file: File,
  language: "vi" | "en",
): Promise<ParseResult> {
  const formData = new FormData();
  formData.append("file", file);

  const params = new URLSearchParams({ language, today: localToday() });
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/parse-batch?${params}`, {
      method: "POST",
      body: formData,
      signal: AbortSignal.timeout(BATCH_TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new ApiError("Parsing the file took too long", 408, "timeout");
    }
    throw err;
  }
  return readResult(res, "Failed to parse batch file");
}
