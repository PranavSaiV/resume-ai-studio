/**
 * Safely parse a fetch Response body as JSON, falling back to a readable error
 * when a server or platform (e.g. Vercel 500) returns plain text or HTML.
 */
export async function parseJsonResponse<T extends Record<string, unknown>>(
  res: Response,
  fallbackError: string
): Promise<T> {
  const text = await res.text();
  let data: Record<string, unknown> | null = null;

  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      // Non-JSON response (e.g. Vercel HTML/plain-text error page)
    }
  }

  if (!res.ok) {
    const serverMessage =
      (typeof data?.error === "string" && data.error) ||
      (typeof data?.message === "string" && data.message);
    if (serverMessage) {
      throw new Error(serverMessage);
    }
    throw new Error(
      `Server error (${res.status}). ${fallbackError}`
    );
  }

  if (!data) {
    throw new Error(`Unexpected non-JSON response (${res.status}).`);
  }

  return data as T;
}
