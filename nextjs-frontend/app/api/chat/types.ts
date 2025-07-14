// Chat API Request Types
export interface ChatRequest {
  prompt: string;
  mode?: 'code' | 'ask';
  sessionId?: string;
  context?: ChatContext;
}

// Context for maintaining conversation state
export interface ChatContext {
  previousMessages?: Message[];
  workingDirectory?: string;
  files?: FileContext[];
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface FileContext {
  path: string;
  content?: string;
  language?: string;
}

// Chat API Response Types
export interface ChatStreamEvent {
  type: 'update' | 'error' | 'complete';
  data?: any;
  error?: string;
  result?: ChatResult;
}

export interface ChatResult {
  sessionId: string;
  response: string;
  files?: GeneratedFile[];
  commands?: ExecutedCommand[];
  metadata?: ResultMetadata;
}

export interface GeneratedFile {
  path: string;
  content: string;
  action: 'create' | 'update' | 'delete';
}

export interface ExecutedCommand {
  command: string;
  output?: string;
  exitCode?: number;
}

export interface ResultMetadata {
  tokensUsed?: number;
  executionTime?: number;
  sandboxId?: string;
} 