import { csv, type Data } from "./model";
import { operationalText } from "./locale";

export function airtableCsv(data: Data, table: "clients" | "tasks") {
  if (table === "clients") {
    return csv(
      data.clients.map(({ id, name, owner, stage, milestone, renewal, risk, notes }) => ({
        id, name, owner, stage, milestone: operationalText(milestone), renewal,
        risk, notes: operationalText(notes),
      })),
      ["id", "name", "owner", "stage", "milestone", "renewal", "risk", "notes"],
    );
  }
  return csv(
    data.tasks.map(({ id, title, owner, client, due, priority, status, dependency, classification, kind, resolution }) => ({
      id, title: operationalText(title), owner, client, due, priority, status,
      dependency, classification, kind: kind ?? "Onboarding",
      resolution: resolution ?? "",
    })),
    ["id", "title", "owner", "client", "due", "priority", "status", "dependency", "classification", "kind", "resolution"],
  );
}
