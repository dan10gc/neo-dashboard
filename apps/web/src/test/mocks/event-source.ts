/** Stand-in for the browser's EventSource, with helpers to simulate messages */
export class MockEventSource {
  url: string;
  private _onopen: ((event: Event) => void) | null = null;
  private _onerror: ((event: Event) => void) | null = null;
  readyState: number = 0;
  private listeners: Map<string, ((event: MessageEvent) => void)[]> = new Map();

  constructor(url: string) {
    this.url = url;
    // Use setTimeout to ensure onopen handler is set first
    setTimeout(() => {
      this.readyState = 1; // OPEN
      if (this._onopen) {
        this._onopen(new Event("open"));
      }
    }, 0);
  }

  set onopen(handler: ((event: Event) => void) | null) {
    this._onopen = handler;
    // If already connected, call handler immediately
    if (handler && this.readyState === 1) {
      handler(new Event("open"));
    }
  }

  get onopen() {
    return this._onopen;
  }

  set onerror(handler: ((event: Event) => void) | null) {
    this._onerror = handler;
  }

  get onerror() {
    return this._onerror;
  }

  addEventListener(type: string, listener: (event: MessageEvent) => void) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, []);
    }
    this.listeners.get(type)!.push(listener);
  }

  removeEventListener(type: string, listener: (event: MessageEvent) => void) {
    const listeners = this.listeners.get(type);
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  close() {
    this.readyState = 2; // CLOSED
  }

  // Test helper to simulate events
  simulateEvent(type: string, data: unknown) {
    const listeners = this.listeners.get(type);
    if (listeners) {
      const event = new MessageEvent("message", {
        data: JSON.stringify(data),
      });
      listeners.forEach((listener) => listener(event));
    }
  }

  // Test helper to simulate error
  simulateError() {
    if (this._onerror) {
      this._onerror(new Event("error"));
    }
  }
}
