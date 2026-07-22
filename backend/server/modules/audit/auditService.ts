export class AuditService {
  private entries: Array<Record<string, unknown>> = [];

  record(entry: Record<string, unknown>) {
    this.entries.push(entry);
    return entry;
  }

  list() {
    return { entries: this.entries };
  }
}
