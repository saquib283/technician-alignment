type EventHandler = (payload: any) => void;

class WebSocketClient {
  private url: string;
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private baseReconnectDelay = 1000;
  private listeners: Map<string, Set<EventHandler>> = new Map();
  public state: 'connecting' | 'open' | 'closed' | 'error' = 'closed';

  constructor(url: string) {
    this.url = url;
  }

  connect() {
    if (this.state === 'connecting' || this.state === 'open') return;
    
    this.state = 'connecting';
    this.ws = new WebSocket(this.url);

    this.ws.onopen = () => {
      this.state = 'open';
      this.reconnectAttempts = 0;
      console.log('WebSocket connected');
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.event && this.listeners.has(data.event)) {
          this.listeners.get(data.event)!.forEach(handler => handler(data.payload));
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message', err);
      }
    };

    this.ws.onclose = () => {
      this.state = 'closed';
      this.ws = null;
      this.handleReconnect();
    };

    this.ws.onerror = () => {
      this.state = 'error';
      // Suppress console.error to avoid Next.js dev overlay popping up.
      // onclose will be called after onerror usually, handling the reconnect.
    };
  }

  private handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnect attempts reached');
      return;
    }

    const delay = Math.min(this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts), 30000);
    this.reconnectAttempts++;
    console.log(`Reconnecting in ${delay}ms... (Attempt ${this.reconnectAttempts})`);
    
    setTimeout(() => {
      this.connect();
    }, delay);
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.state = 'closed';
    }
  }

  subscribe(event: string, handler: EventHandler): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);

    // Provide unsubscribe function
    return () => {
      const handlers = this.listeners.get(event);
      if (handlers) {
        handlers.delete(handler);
      }
    };
  }
}

// Singleton instance
// Using an env var or a mock local URL.
const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4000';
// Add SSR guard
export const wsClient = typeof window !== 'undefined' ? new WebSocketClient(wsUrl) : null as any;
