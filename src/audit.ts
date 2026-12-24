export type AuditDecision =
  | "Approved"
  | "Rejected"
  | "Task saved"
  | "Client saved";
export interface AuditSnapshot {
  owner: string;
  due?: string;
  status?: string;
  risk?: { raw: number; normalized: number };
}
export interface AuditEvent {
  id: string;
  at: string;
  decision: AuditDecision;
  record: {
    id: string;
    kind: "task" | "client";
    title: string;
    client: string;
  };
  before: AuditSnapshot | null;
  after: AuditSnapshot;
  evidence: { factor: string; points: number }[];
  dependencies: string[];
  reason?: string;
}

export function validAudit(value: unknown): value is AuditEvent {
  if (!value || typeof value !== "object") return false;
  const event = value as Partial<AuditEvent>;
  const snapshot = (item: unknown): item is AuditSnapshot => {
    if (!item || typeof item !== "object") return false;
    const v = item as AuditSnapshot;
    return (
      typeof v.owner === "string" &&
      (v.due === undefined || typeof v.due === "string") &&
      (v.status === undefined || typeof v.status === "string") &&
      (v.risk === undefined ||
        (!!v.risk &&
          Number.isFinite(v.risk.raw) &&
          Number.isFinite(v.risk.normalized)))
    );
  };
  return (
    typeof event.id === "string" &&
    typeof event.at === "string" &&
    Number.isFinite(Date.parse(event.at)) &&
    ["Approved", "Rejected", "Task saved", "Client saved"].includes(
      event.decision ?? "",
    ) &&
    !!event.record &&
    typeof event.record.id === "string" &&
    ["task", "client"].includes(event.record.kind) &&
    typeof event.record.title === "string" &&
    typeof event.record.client === "string" &&
    (event.before === null || snapshot(event.before)) &&
    snapshot(event.after) &&
    Array.isArray(event.evidence) &&
    event.evidence.every(
      (item) =>
        item && typeof item.factor === "string" && Number.isFinite(item.points),
    ) &&
    Array.isArray(event.dependencies) &&
    event.dependencies.every((item) => typeof item === "string") &&
    (event.reason === undefined || typeof event.reason === "string")
  );
}
