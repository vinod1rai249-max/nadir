import { ApiError, type PlanRequest, type PlanResponse, type RegimenInfo, type SourceInfo } from "./types";

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(path, init);
  } catch {
    throw new ApiError("network", 0);
  }
  if (!r.ok) {
    let code = "http_error";
    try {
      const j = await r.json();
      code = j?.error?.code ?? (r.status === 422 ? "invalid_input" : code);
    } catch { /* keep default */ }
    throw new ApiError(code, r.status);
  }
  return r.json() as Promise<T>;
}

export const api = {
  plan: (req: PlanRequest) =>
    call<PlanResponse>("/api/v1/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req) }),
  regimens: () => call<RegimenInfo[]>("/api/v1/regimens"),
  sources: () => call<SourceInfo[]>("/api/v1/sources"),
};
