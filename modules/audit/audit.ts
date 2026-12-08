// Audit Log（変更要求 v1.1 §36）。レポートの作成・承認・公開・出力、発行・決済などを記録する。
import { Repository, newId } from "../repository/repository.ts";
import type { OrgRecord } from "../repository/repository.ts";

export interface AuditEntry extends OrgRecord {
  at: string;
  programId: string | null;
  userId: string;
  userName: string;
  action: string; // 例: "report.publish"
  target: string; // 対象ID
  detail: string;
}

export const AUDIT = "audit";

export function logAudit(repo: Repository, entry: Omit<AuditEntry, "id" | "organizationId" | "at"> & { at?: string }): AuditEntry {
  const at = entry.at ?? new Date().toISOString();
  return repo.put<AuditEntry>(AUDIT, { ...entry, at, id: newId("aud", new Date(at)), organizationId: repo.organizationId });
}

export function listAudit(repo: Repository, programId?: string): AuditEntry[] {
  return repo
    .list<AuditEntry>(AUDIT)
    .filter((x) => !programId || x.programId === programId)
    .sort((a, b) => (a.at < b.at ? 1 : -1));
}
