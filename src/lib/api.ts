// Browser-side helper for calling /api/do/<op>. Never throws: always returns a result to show.
import type { ActionState } from "./validate";

export type OpParams = Record<string, string | number | null | undefined>;

export async function callOp(op: string, params: OpParams = {}, body?: FormData): Promise<ActionState> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== null && v !== undefined && v !== "") qs.set(k, String(v));
  let res: Response;
  try {
    res = await fetch(`/api/do/${op}${qs.size ? `?${qs}` : ""}`, {
      method: "POST",
      body: body ?? new FormData(),
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    return { error: "No internet connection. Please check your network and try again." };
  }
  if (res.status === 401 && op !== "login") {
    window.location.assign("/login");
    return { error: "Your session has expired. Please sign in again." };
  }
  try {
    return (await res.json()) as ActionState;
  } catch {
    return { error: "The server sent an unexpected response. Please try again." };
  }
}
