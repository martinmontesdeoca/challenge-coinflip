export interface Operation {
  readonly signal: AbortSignal;
  isCurrent(): boolean;
}

// Cancellation also invalidates completions from adapters that finish after abort.
export class OperationScope {
  private controller: AbortController | null = null;
  private version = 0;

  begin(): Operation {
    this.cancel();
    const controller = new AbortController();
    const version = this.version;
    this.controller = controller;
    return {
      signal: controller.signal,
      isCurrent: () => this.version === version && !controller.signal.aborted,
    };
  }

  cancel(): void {
    this.version += 1;
    this.controller?.abort();
    this.controller = null;
  }
}
