const MINUTE = 60_000;

/** Counts how often each address did something in the current minute. */
export class RateLimit {
  private readonly counts = new Map<string, number>();
  private minute = 0;

  constructor(private readonly most: number) {}

  allows(address = ""): boolean {
    const minute = Math.floor(Date.now() / MINUTE);
    if (minute !== this.minute) this.counts.clear();
    this.minute = minute;
    const count = (this.counts.get(address) ?? 0) + 1;
    this.counts.set(address, count);
    return count <= this.most;
  }
}
