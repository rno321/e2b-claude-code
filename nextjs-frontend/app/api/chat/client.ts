/**
 * Client-side utility for consuming the VibeKit Chat API
 * This can be used in React components or any client-side code
 */

import { ChatRequest, ChatStreamEvent, ChatResult } from './types';

export class VibeKitChatClient {
  private baseUrl: string;
  private decoder = new TextDecoder();

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl;
  }

  /**
   * Send a chat request and handle the streaming response
   */
  async chat(
    request: ChatRequest,
    handlers: {
      onUpdate?: (data: any) => void;
      onError?: (error: string) => void;
      onComplete?: (result: ChatResult) => void;
    }
  ): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to connect to chat API');
      }

      if (!response.body) {
        throw new Error('Response body is empty');
      }

      const reader = response.body.getReader();
      await this.processStream(reader, handlers);
    } catch (error) {
      if (handlers.onError) {
        handlers.onError(error instanceof Error ? error.message : 'Unknown error');
      }
    }
  }

  /**
   * Process the streaming response
   */
  private async processStream(
    reader: ReadableStreamDefaultReader<Uint8Array>,
    handlers: {
      onUpdate?: (data: any) => void;
      onError?: (error: string) => void;
      onComplete?: (result: ChatResult) => void;
    }
  ): Promise<void> {
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += this.decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.trim()) {
          try {
            const event: ChatStreamEvent = JSON.parse(line);
            this.handleEvent(event, handlers);
          } catch (error) {
            console.error('Failed to parse event:', error);
          }
        }
      }
    }

    // Process any remaining data in buffer
    if (buffer.trim()) {
      try {
        const event: ChatStreamEvent = JSON.parse(buffer);
        this.handleEvent(event, handlers);
      } catch (error) {
        console.error('Failed to parse final event:', error);
      }
    }
  }

  /**
   * Handle individual streaming events
   */
  private handleEvent(
    event: ChatStreamEvent,
    handlers: {
      onUpdate?: (data: any) => void;
      onError?: (error: string) => void;
      onComplete?: (result: ChatResult) => void;
    }
  ): void {
    switch (event.type) {
      case 'update':
        if (handlers.onUpdate && event.data) {
          handlers.onUpdate(event.data);
        }
        break;
      case 'error':
        if (handlers.onError && event.error) {
          handlers.onError(event.error);
        }
        break;
      case 'complete':
        if (handlers.onComplete && event.result) {
          handlers.onComplete(event.result);
        }
        break;
    }
  }

  /**
   * Get session data
   */
  async getSession(sessionId: string): Promise<any> {
    const response = await fetch(`${this.baseUrl}/api/chat/session/${sessionId}`);
    if (!response.ok) {
      throw new Error('Failed to get session');
    }
    const data = await response.json();
    return data.session;
  }

  /**
   * Clear session data
   */
  async clearSession(sessionId: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/api/chat/session/${sessionId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error('Failed to clear session');
    }
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`);
      return response.ok;
    } catch {
      return false;
    }
  }
}

// Example usage:
/*
const client = new VibeKitChatClient();

await client.chat(
  {
    prompt: "Create a React todo list component",
    mode: "code"
  },
  {
    onUpdate: (data) => {
      console.log('Update:', data);
    },
    onError: (error) => {
      console.error('Error:', error);
    },
    onComplete: (result) => {
      console.log('Complete:', result);
    }
  }
);
*/ 