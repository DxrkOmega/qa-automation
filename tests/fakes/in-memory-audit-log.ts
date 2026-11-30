import type { AuditEntry, AuditLog } from '../../src/throttled-quote-service';

export class InMemoryAuditLog implements AuditLog {
  readonly entries: AuditEntry[] = [];

  async add(entry: AuditEntry): Promise<void> {
    this.entries.push(entry);
  }

  get statuses(): string[] {
    return this.entries.map((e) => e.status);
  }
}
