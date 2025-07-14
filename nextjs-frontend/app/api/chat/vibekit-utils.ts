import { VibeKit, VibeKitConfig } from '@vibe-kit/sdk';
import { ChatContext, FileContext } from './types';

// Create vibekit configuration with optional overrides
export function createVibeKitConfig(overrides?: Partial<VibeKitConfig>): VibeKitConfig {
  const baseConfig: VibeKitConfig = {
    agent: {
      type: 'claude-code',
      modelName: process.env.CLAUDE_MODEL || 'claude-3-sonnet-20240229',
      apiKey: process.env.ANTHROPIC_API_KEY!,
    },
    sandbox: {
      provider: 'daytona',
      config: {
        workspaceId: process.env.DAYTONA_WORKSPACE_ID,
      }
    },
    telemetry: {
      enabled: process.env.TELEMETRY_ENABLED === 'true',
    }
  };

  return {
    ...baseConfig,
    ...overrides,
    agent: {
      ...baseConfig.agent,
      ...overrides?.agent,
    },
    sandbox: {
      ...baseConfig.sandbox,
      ...overrides?.sandbox,
      config: {
        ...baseConfig.sandbox?.config,
        ...overrides?.sandbox?.config,
      }
    }
  };
}

// Format prompt with context
export function formatPromptWithContext(prompt: string, context?: ChatContext): string {
  if (!context) return prompt;

  let formattedPrompt = prompt;

  // Add previous messages context
  if (context.previousMessages && context.previousMessages.length > 0) {
    const conversationHistory = context.previousMessages
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');
    formattedPrompt = `Previous conversation:\n${conversationHistory}\n\nCurrent request: ${prompt}`;
  }

  // Add working directory context
  if (context.workingDirectory) {
    formattedPrompt += `\n\nWorking directory: ${context.workingDirectory}`;
  }

  // Add file context
  if (context.files && context.files.length > 0) {
    const filesContext = context.files
      .map(file => formatFileContext(file))
      .join('\n\n');
    formattedPrompt += `\n\nRelevant files:\n${filesContext}`;
  }

  return formattedPrompt;
}

// Format file context for inclusion in prompt
function formatFileContext(file: FileContext): string {
  let formatted = `File: ${file.path}`;
  if (file.language) {
    formatted += ` (${file.language})`;
  }
  if (file.content) {
    formatted += `\n\`\`\`${file.language || ''}\n${file.content}\n\`\`\``;
  }
  return formatted;
}

// Validate environment configuration
export function validateEnvironment(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!process.env.ANTHROPIC_API_KEY) {
    errors.push('ANTHROPIC_API_KEY is required');
  }

 

  if (!process.env.DAYTONA_API_KEY) {
    errors.push('DAYTONA_API_KEY is required');
  }

  if (!process.env.DAYTONA_WORKSPACE_ID) {
    errors.push('DAYTONA_WORKSPACE_ID is required');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

// Create a singleton vibekit instance
let vibeKitInstance: VibeKit | null = null;

export function getVibeKitInstance(config?: VibeKitConfig): VibeKit {
  if (!vibeKitInstance) {
    vibeKitInstance = new VibeKit(config || createVibeKitConfig());
  }
  return vibeKitInstance;
}

// Session management utilities
const sessions = new Map<string, any>();

export function saveSession(sessionId: string, data: any): void {
  sessions.set(sessionId, {
    ...data,
    lastUpdated: new Date().toISOString()
  });
}

export function getSession(sessionId: string): any | undefined {
  return sessions.get(sessionId);
}

export function clearSession(sessionId: string): void {
  sessions.delete(sessionId);
}

// Generate a unique session ID
export function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
} 