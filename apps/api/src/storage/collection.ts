/**
 * Where a collection's documents are saved. Firestore in production; none in development
 * and tests, where data lives only in memory.
 */
export interface DocumentBackend {
  loadAll(collection: string): Promise<{ id: string; data: unknown }[]>;
  save(collection: string, id: string, data: unknown): Promise<void>;
  remove(collection: string, id: string): Promise<void>;
}

/** Saving failed; the change is kept and retried with the next save. */
export class StorageError extends Error {}

/**
 * Records kept in memory for fast, synchronous reads, and written through to a backend.
 * Services change records in place and mark them changed; `flush()` saves every changed
 * record (and waits for background work such as alert emails) before the API answers, so
 * nothing is lost when Cloud Run stops the server. Changes that fail to save stay pending
 * and are retried by the next flush.
 *
 * Reads come from memory, so only one server instance may run (--max-instances 1).
 */
export class Collection<T extends { id: string }> {
  private readonly items = new Map<string, T>();
  private readonly changed = new Set<string>();
  private readonly removed = new Set<string>();
  private readonly tasks = new Set<Promise<unknown>>();

  readonly name: string;
  private readonly backend?: DocumentBackend;

  constructor(name: string, backend?: DocumentBackend) {
    this.name = name;
    this.backend = backend;
  }

  /** Load every saved record. Call once, before the server starts answering. */
  async load() {
    if (!this.backend) return 0;
    const documents = await this.backend.loadAll(this.name);
    for (const { id, data } of documents) this.items.set(id, data as T);
    return documents.length;
  }

  get(id: string) {
    return this.items.get(id);
  }

  values() {
    return this.items.values();
  }

  entries() {
    return this.items.entries();
  }

  /** Add or replace a record, and save it with the next flush. */
  set(item: T) {
    this.items.set(item.id, item);
    this.touch(item.id);
  }

  /** Mark a record changed in place, so the next flush saves it. */
  touch(id: string) {
    if (!this.items.has(id)) return;
    this.removed.delete(id);
    this.changed.add(id);
  }

  delete(id: string) {
    const existed = this.items.delete(id);
    this.changed.delete(id);
    if (existed) this.removed.add(id);
    return existed;
  }

  /** Background work (an alert email) that changes records; flush waits for it. */
  track(task: Promise<unknown>) {
    const tracked = task.catch(() => undefined).finally(() => this.tasks.delete(tracked));
    this.tasks.add(tracked);
  }

  get pending() {
    return this.changed.size + this.removed.size + this.tasks.size;
  }

  /** Save every changed record. Throws StorageError if any could not be saved. */
  async flush() {
    while (this.tasks.size) await Promise.all([...this.tasks]);
    if (!this.backend) {
      this.changed.clear();
      this.removed.clear();
      return;
    }
    const backend = this.backend;
    const writes = [
      ...[...this.changed].map((id) => ({ id, run: () => backend.save(this.name, id, this.items.get(id)), done: () => this.changed.delete(id) })),
      ...[...this.removed].map((id) => ({ id, run: () => backend.remove(this.name, id), done: () => this.removed.delete(id) })),
    ];
    const failures: string[] = [];
    await Promise.all(writes.map(async (write) => {
      try {
        // Snapshot taken when the write starts; a change made meanwhile marks it again.
        write.done();
        await write.run();
      } catch (error) {
        if (this.items.has(write.id)) this.changed.add(write.id);
        else this.removed.add(write.id);
        failures.push(`${write.id}: ${error instanceof Error ? error.message : 'unknown error'}`);
      }
    }));
    if (failures.length) throw new StorageError(`Could not save ${failures.length} ${this.name} record(s): ${failures.slice(0, 3).join('; ')}`);
  }
}
