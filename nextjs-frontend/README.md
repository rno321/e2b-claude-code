# VibeKit Chat API with Daytona Sandbox

A Next.js API that uses [VibeKit](https://www.vibekit.sh/) to interact with Claude Code running in a Daytona sandbox. This API provides a streaming chat interface for code generation and assistance.

## Features

- 🚀 Streaming API responses using Server-Sent Events
- 🤖 Claude Code integration via VibeKit
- 🔒 Secure sandbox execution with Daytona
- 💾 Session management for conversation context
- 📝 TypeScript support with full type definitions
- 🔍 Environment validation and error handling

## Prerequisites

- Node.js 18+ and pnpm
- Anthropic API key for Claude
- Daytona sandbox setup and credentials

## Installation

1. Install dependencies:
```bash
pnpm install
```

2. Copy the environment variables template:
```bash
cp .env.local.example .env.local
```

3. Configure your environment variables in `.env.local`:
```env
# Anthropic API Configuration
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# Claude Model Configuration
CLAUDE_MODEL=claude-3-sonnet-20240229

# Daytona Sandbox Configuration
DAYTONA_API_URL=http://localhost:3000
DAYTONA_API_KEY=your_daytona_api_key_here
DAYTONA_WORKSPACE_ID=your_daytona_workspace_id_here

# Telemetry Configuration (optional)
TELEMETRY_ENABLED=false
```

## API Endpoints

### POST /api/chat
Main chat endpoint for interacting with Claude Code.

**Request Body:**
```typescript
{
  "prompt": string,           // The user's prompt (required)
  "mode": "code" | "ask",     // Generation mode (default: "code")
  "sessionId": string,        // Session ID for context (optional)
  "context": {                // Additional context (optional)
    "previousMessages": [{
      "role": "user" | "assistant",
      "content": string,
      "timestamp": string
    }],
    "workingDirectory": string,
    "files": [{
      "path": string,
      "content": string,
      "language": string
    }]
  }
}
```

**Response:**
Streaming response with Server-Sent Events. Each event is a JSON object:

```typescript
// Update event
{
  "type": "update",
  "data": any
}

// Error event
{
  "type": "error",
  "error": string
}

// Completion event
{
  "type": "complete",
  "result": {
    "sessionId": string,
    "response": string,
    "files": [{
      "path": string,
      "content": string,
      "action": "create" | "update" | "delete"
    }],
    "commands": [{
      "command": string,
      "output": string,
      "exitCode": number
    }],
    "metadata": {
      "tokensUsed": number,
      "executionTime": number,
      "sandboxId": string
    }
  }
}
```

### GET /api/chat
Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "service": "vibekit-chat-api",
  "sandbox": "daytona",
  "agent": "claude-code"
}
```

### GET /api/chat/session/[sessionId]
Retrieve session data.

**Response:**
```json
{
  "session": {
    "result": { ... },
    "context": { ... },
    "timestamp": "2024-01-20T10:30:00Z",
    "lastUpdated": "2024-01-20T10:35:00Z"
  }
}
```

### DELETE /api/chat/session/[sessionId]
Clear a session.

**Response:**
```json
{
  "message": "Session cleared successfully",
  "sessionId": "session_123456789_abc"
}
```

## Usage Examples

### Basic Code Generation

```javascript
const response = await fetch('/api/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    prompt: "Create a React component for a todo list",
    mode: "code"
  })
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  
  const text = decoder.decode(value);
  const lines = text.split('\n').filter(Boolean);
  
  for (const line of lines) {
    const event = JSON.parse(line);
    console.log('Event:', event);
  }
}
```

### With Context

```javascript
const response = await fetch('/api/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    prompt: "Add a delete button to each todo item",
    mode: "code",
    sessionId: "session_123456789_abc",
    context: {
      previousMessages: [{
        role: "user",
        content: "Create a React component for a todo list",
        timestamp: "2024-01-20T10:30:00Z"
      }],
      files: [{
        path: "components/TodoList.tsx",
        content: "// ... existing component code ...",
        language: "typescript"
      }]
    }
  })
});
```

## Architecture

```
nextjs-frontend/
├── app/
│   └── api/
│       └── chat/
│           ├── route.ts              # Main chat endpoint
│           ├── types.ts              # TypeScript type definitions
│           ├── vibekit-utils.ts      # Utility functions
│           └── session/
│               └── [sessionId]/
│                   └── route.ts      # Session management endpoints
├── .env.local.example                # Environment variables template
├── package.json
└── README.md
```

## Development

Run the development server:

```bash
pnpm dev
```

The API will be available at `http://localhost:3000/api/chat`

## Testing

You can test the API using curl:

```bash
# Health check
curl http://localhost:3000/api/chat

# Chat request
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Create a simple hello world function",
    "mode": "code"
  }'
```

## Error Handling

The API includes comprehensive error handling:

- Environment validation on startup
- Request validation
- Streaming error propagation
- Graceful error responses

Common errors:
- `400`: Missing required parameters
- `500`: Configuration errors or internal server errors

## Security Considerations

- API keys are server-side only
- Environment variables are validated on startup
- Session data is stored in-memory (consider persistent storage for production)
- All sandbox operations are isolated in Daytona

## License

This project is part of the autoflows/sandboxes/e2b-claude-code repository.
