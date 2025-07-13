# Claude E2B Integration

A TypeScript implementation that abstracts E2B sandbox logic for Claude Code integration, following VibeKit patterns but simplified for direct usage.

## 🏗️ Architecture

This implementation follows the same architectural patterns as VibeKit but streamlined for E2B sandbox usage:

```
┌─────────────────────────┐    API Calls    ┌─────────────────────────┐
│   Your Application     │ ◄──────────────► │     E2B Cloud          │
│                         │                  │                         │
│ ClaudeE2BAgent         │                  │ Sandbox Instance        │
│ ├─ Command Builder     │                  │ ├─ Claude Code CLI      │
│ ├─ Stream Buffer       │                  │ ├─ Python Environment   │
│ └─ Sandbox Manager     │                  │ └─ File System          │
└─────────────────────────┘                  └─────────────────────────┘
```

## ✨ Features

- 🤖 **Direct Claude Code Integration** - Uses the same `claude` CLI as VibeKit
- 🏗️ **E2B Sandbox Abstraction** - Simplified but powerful sandbox management
- 📡 **Real-time Streaming** - JSON stream parsing with buffer management
- 🔧 **Multiple Execution Modes** - Ask (research) and Code (modification) modes
- 💬 **Interactive & Programmatic** - Both CLI and library usage patterns
- 🛡️ **Error Handling** - Robust error handling with proper cleanup
- 🔄 **Session Management** - Persistent sandbox sessions
- ⚡ **Command Execution** - Direct command execution alongside Claude Code

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install @e2b/code-interpreter tsx
# or
pnpm add @e2b/code-interpreter tsx
```

### 2. Environment Setup

```bash
cp .env.example .env
# Edit .env with your API keys
```

Required environment variables:
- `E2B_API_KEY` - Your E2B API key
- `ANTHROPIC_API_KEY` - Your Anthropic API key

### 3. Basic Usage

```typescript
import { ClaudeE2BAgent } from './claude-e2b.js';

const agent = new ClaudeE2BAgent({
  e2bApiKey: process.env.E2B_API_KEY!,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY!,
});

// Research mode (no file changes)
await agent.generateCode(
  "What files are in this workspace?",
  "ask",
  {
    onUpdate: (content) => process.stdout.write(content),
    onComplete: (result) => console.log(`Completed: ${result.exitCode}`)
  }
);

// Code generation mode (can modify files)
await agent.generateCode(
  "Create a simple Express.js server",
  "code",
  {
    onUpdate: (content) => process.stdout.write(content)
  }
);

// Direct command execution
await agent.executeCommand("ls -la", {
  onUpdate: (output) => console.log(output)
});

// Cleanup
await agent.destroy();
```

### 4. Run Examples

```bash
# Basic example
npx tsx claude-e2b.ts

# Interactive mode
npx tsx examples/basic-usage.ts --interactive

# Library usage example
npx tsx examples/basic-usage.ts
```

## 📚 API Reference

### ClaudeE2BAgent

#### Constructor Options

```typescript
interface ClaudeE2BConfig {
  e2bApiKey: string;           // Required: E2B API key
  anthropicApiKey: string;     // Required: Anthropic API key
  templateId?: string;         // Optional: E2B template (default: "vibekit-claude")
  model?: string;              // Optional: Claude model (default: "claude-sonnet-4-20250514")
  workingDirectory?: string;   // Optional: Working dir (default: "/workspace")
  timeoutMs?: number;          // Optional: Timeout (default: 24 hours)
}
```

#### Methods

##### `generateCode(prompt, mode?, callbacks?)`
Main method for Claude Code interaction.

```typescript
await agent.generateCode(
  "Create a Python web scraper",  // prompt
  "code",                         // mode: "ask" | "code"
  {
    onUpdate: (content) => {},    // Stream callback
    onError: (error) => {},       // Error callback  
    onComplete: (result) => {}    // Completion callback
  }
);
```

**Modes:**
- `"ask"` - Research only, no file modifications (uses `--disallowedTools`)
- `"code"` - Full capabilities, can modify files (default)

##### `executeCommand(command, callbacks?, background?)`
Execute arbitrary shell commands in the sandbox.

```typescript
await agent.executeCommand("npm install express", {
  onUpdate: (output) => console.log(output),
  onComplete: (result) => console.log(`Exit code: ${result.exitCode}`)
});
```

##### `destroy()`
Clean up and terminate the sandbox.

```typescript
await agent.destroy();
```

##### Utility Methods

```typescript
agent.getSandboxId();           // Get current sandbox ID
await agent.getHost(3000);      // Get host URL for port
```

### StreamCallbacks Interface

```typescript
interface StreamCallbacks {
  onUpdate?: (message: string) => void;     // Real-time content updates
  onError?: (error: string) => void;        // Error messages
  onComplete?: (response: ClaudeResponse) => void;  // Final result
}
```

### Response Interface

```typescript
interface ClaudeResponse {
  exitCode: number;    // Command exit code
  stdout: string;      // Complete stdout output
  stderr: string;      // Complete stderr output  
  sandboxId: string;   // E2B sandbox identifier
}
```

## 🔧 Advanced Usage

### Custom E2B Template

```typescript
const agent = new ClaudeE2BAgent({
  e2bApiKey: process.env.E2B_API_KEY!,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY!,
  templateId: "my-custom-template",  // Your custom E2B template
  workingDirectory: "/app"
});
```

### Multiple Agents with Different Models

```typescript
const sonnetAgent = new ClaudeE2BAgent({
  e2bApiKey: process.env.E2B_API_KEY!,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY!,
  model: "claude-sonnet-4-20250514"
});

const haikuAgent = new ClaudeE2BAgent({
  e2bApiKey: process.env.E2B_API_KEY!,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY!,
  model: "claude-3-haiku-20241022"
});
```

### Background Command Execution

```typescript
// Start a long-running process in background
await agent.executeCommand("npm run dev", {
  onUpdate: (output) => console.log("Server:", output)
}, true);  // background = true

// Continue with other operations
await agent.generateCode("Add a new route to the running server", "code");
```

## 🎯 Comparison with VibeKit

| Feature | This Implementation | VibeKit |
|---------|-------------------|---------|
| **Simplicity** | ✅ Minimal abstraction | ❌ Multiple layers |
| **E2B Focus** | ✅ Optimized for E2B | ✅ Multi-provider |
| **Direct Control** | ✅ Direct Claude CLI access | ✅ Via abstraction |
| **Multi-Agent** | ❌ Claude only | ✅ Claude, Codex, Gemini, OpenCode |
| **Dependencies** | ✅ Minimal | ❌ Many dependencies |
| **Learning Curve** | ✅ Simple API | ❌ Complex configuration |

## 🛠️ Development

### Build

```bash
npm run build
```

### Type Checking

```bash
npx tsc --noEmit
```

### Running Tests

```bash
# Test basic functionality
npx tsx claude-e2b.ts

# Test with custom prompt
E2B_API_KEY=xxx ANTHROPIC_API_KEY=xxx npx tsx claude-e2b.ts
```

## 📋 Requirements

- Node.js 18+
- E2B API key ([get one here](https://e2b.dev))
- Anthropic API key ([get one here](https://console.anthropic.com))
- TypeScript knowledge

## 🔗 Related Projects

- [VibeKit](https://vibekit.sh) - Full-featured multi-agent SDK
- [E2B](https://e2b.dev) - Code execution sandboxes
- [Claude Code](https://claude.ai/claude-code) - Anthropic's coding assistant

## 📄 License

MIT - see LICENSE file for details.

---

Built with ❤️ following VibeKit patterns but optimized for simplicity and E2B integration. 