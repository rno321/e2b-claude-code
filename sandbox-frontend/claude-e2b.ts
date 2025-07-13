#!/usr/bin/env -S npx tsx
/**
 * Claude E2B Integration - TypeScript implementation following VibeKit patterns
 * Spins up E2B sandbox and sends prompts to claude-code running inside it
 */
import { config } from "dotenv";

// Load environment variables from .env file
config();

import { Sandbox as E2BSandbox } from "@e2b/code-interpreter";

// Configuration types
export interface ClaudeE2BConfig {
  e2bApiKey: string;
  anthropicApiKey: string;
  templateId?: string;
  model?: string;
  workingDirectory?: string;
  timeoutMs?: number;
}

export interface ClaudeResponse {
  exitCode: number;
  stdout: string;
  stderr: string;
  sandboxId: string;
}

export interface StreamCallbacks {
  onUpdate?: (message: string) => void;
  onError?: (error: string) => void;
  onComplete?: (response: ClaudeResponse) => void;
}

// StreamingBuffer class to handle chunked JSON data (from VibeKit)
class StreamingBuffer {
  private buffer = "";
  private onComplete: (data: string) => void;

  constructor(onComplete: (data: string) => void) {
    this.onComplete = onComplete;
  }

  append(chunk: string): void {
    // Filter out null bytes that can corrupt JSON parsing
    const cleanChunk = chunk.replace(/\0/g, '');
    this.buffer += cleanChunk;
    this.processBuffer();
  }

  private processBuffer(): void {
    let bracketCount = 0;
    let inString = false;
    let escaped = false;
    let start = 0;

    for (let i = 0; i < this.buffer.length; i++) {
      const char = this.buffer[i];

      if (escaped) {
        escaped = false;
        continue;
      }

      if (char === "\\") {
        escaped = true;
        continue;
      }

      if (char === '"') {
        inString = !inString;
        continue;
      }

      if (inString) {
        continue;
      }

      if (char === "{") {
        bracketCount++;
      } else if (char === "}") {
        bracketCount--;

        if (bracketCount === 0) {
          // Found complete JSON object
          const jsonStr = this.buffer.slice(start, i + 1);
          try {
            // Validate JSON before calling callback
            JSON.parse(jsonStr);
            this.onComplete(jsonStr);
          } catch (e) {
            // Invalid JSON, continue buffering
          }

          // Move to next potential JSON object
          start = i + 1;

          // If there's a newline after this JSON, skip it
          if (start < this.buffer.length && this.buffer[start] === "\n") {
            start++;
          }
        }
      }
    }

    // Keep only the remaining unparsed part
    this.buffer = this.buffer.slice(start);
  }

  // Handle any remaining non-JSON output (like raw text)
  flush(): void {
    if (this.buffer.trim()) {
      // If it's not JSON, pass it through as-is
      this.onComplete(this.buffer);
      this.buffer = "";
    }
  }
}

// E2B Sandbox wrapper
export class E2BSandboxInstance {
  constructor(private sandbox: E2BSandbox) {}

  get sandboxId(): string {
    return this.sandbox.sandboxId;
  }

  async executeCommand(
    command: string,
    callbacks?: StreamCallbacks,
    background: boolean = false
  ): Promise<ClaudeResponse> {
    const result = {
      exitCode: 0,
      stdout: "",
      stderr: "",
      sandboxId: this.sandboxId,
    };

    try {
      if (background) {
        // For background execution
        await this.sandbox.commands.run(command, {
          background: true,
          onStdout: (data) => {
            result.stdout += data;
            callbacks?.onUpdate?.(data);
          },
          onStderr: (data) => {
            result.stderr += data;
            callbacks?.onError?.(data);
          },
        });
      } else {
        // For synchronous execution with streaming
        const cmdResult = await this.sandbox.commands.run(command, {
          onStdout: (data) => {
            result.stdout += data;
            callbacks?.onUpdate?.(data);
          },
          onStderr: (data) => {
            result.stderr += data;
            callbacks?.onError?.(data);
          },
        });
        
        result.exitCode = cmdResult.exitCode;
      }

      callbacks?.onComplete?.(result);
      return result;
    } catch (error) {
      result.exitCode = 1;
      result.stderr = error instanceof Error ? error.message : String(error);
      callbacks?.onError?.(result.stderr);
      callbacks?.onComplete?.(result);
      return result;
    }
  }

  async kill(): Promise<void> {
    await this.sandbox.kill();
  }

  async pause(): Promise<void> {
    await this.sandbox.pause();
  }

  async getHost(port: number): Promise<string> {
    return await this.sandbox.getHost(port);
  }
}

// Claude Agent class (following VibeKit ClaudeAgent patterns)
export class ClaudeE2BAgent {
  private config: ClaudeE2BConfig;
  private sandboxInstance?: E2BSandboxInstance;

  constructor(config: ClaudeE2BConfig) {
    this.config = {
      templateId: process.env.E2B_TEMPLATE_ID || "fuzhfy2e21lk0wji0mbp",
      model: process.env.CLAUDE_MODEL || "claude-sonnet-4-20250514",
      workingDirectory: process.env.E2B_WORKING_DIRECTORY || "/workspace",
      timeoutMs: process.env.E2B_TIMEOUT_MS ? parseInt(process.env.E2B_TIMEOUT_MS) : 3600000,
      ...config,
    };
  }

  // Escape prompt (from VibeKit ClaudeAgent)
  private escapePrompt(prompt: string): string {
    // Escape backticks and other special characters
    return prompt.replace(/[`"$\\]/g, "\\$&");
  }

  // Get command configuration (following VibeKit pattern)
  private getCommandConfig(prompt: string, mode: "ask" | "code" = "code"): string {
    let instruction: string;
    if (mode === "ask") {
      instruction =
        "Research the repository and answer the user's questions. " +
        "Do NOT make any changes to any files in the repository.";
    } else {
      instruction =
        "Do the necessary changes to the codebase based on the users input.\\n" +
        "Don't ask any follow up questions.";
    }

    const escapedPrompt = this.escapePrompt(prompt);

    return `cd ${this.config.workingDirectory} && echo "${escapedPrompt}" | claude -p --append-system-prompt "${instruction}"${
      mode === "ask" ? ' --disallowedTools "Edit" "Replace" "Write"' : ""
    } --output-format stream-json --verbose --allowedTools "Edit,Write,MultiEdit,Read,Bash" --model ${
      this.config.model
    }`;
  }

  // Get or create sandbox instance
  private async getSandbox(): Promise<E2BSandboxInstance> {
    if (this.sandboxInstance) {
      return this.sandboxInstance;
    }

    if (!this.config.templateId) {
      throw new Error("Template ID is required but not provided");
    }

    console.log("🚀 Creating E2B sandbox...");
    console.log(`📋 Using template: ${this.config.templateId}`);
    
    // Prepare environment variables to pass to the sandbox
    const sandboxEnvs: Record<string, string> = {
      ANTHROPIC_API_KEY: this.config.anthropicApiKey,
    };

    // Pass additional environment variables if they exist
    const envVarsToPass = [
      'MCP_KEY',
      'MCP_PROFILE', 
      'GITHUB_PAT',
      'PREFECT_API_KEY',
      'PREFECT_WORKSPACE',
      'GIT_REPO',
      'GIT_USER_NAME',
      'GIT_USER_EMAIL'
    ];

    envVarsToPass.forEach(envVar => {
      if (process.env[envVar]) {
        sandboxEnvs[envVar] = process.env[envVar]!;
      }
    });

    console.log(`🔧 Passing ${Object.keys(sandboxEnvs).length} environment variables to sandbox`);
    
    const sandbox = await E2BSandbox.create(this.config.templateId, {
      envs: sandboxEnvs,
      apiKey: this.config.e2bApiKey,
      timeoutMs: this.config.timeoutMs,
    });

    this.sandboxInstance = new E2BSandboxInstance(sandbox);
    
    console.log(`✅ Sandbox created: ${this.sandboxInstance.sandboxId}`);
    
    return this.sandboxInstance;
  }

  // Generate code with streaming (main method following VibeKit API)
  async generateCode(
    prompt: string,
    mode: "ask" | "code" = "code",
    callbacks?: StreamCallbacks
  ): Promise<ClaudeResponse> {
    const sandbox = await this.getSandbox();
    const command = this.getCommandConfig(prompt, mode);

    console.log(`🤖 Executing Claude command in ${mode} mode...`);
    console.log(`📝 Prompt: ${prompt}`);
    console.log(`🔧 Full command: ${command}`);
    
    // Enhanced callbacks with JSON streaming
    const streamBuffer = new StreamingBuffer((data) => {
      try {
        // Try to parse as JSON first
        const jsonData = JSON.parse(data);
        if (jsonData.type === "content") {
          callbacks?.onUpdate?.(jsonData.content || "");
        }
      } catch {
        // If not JSON, treat as raw output
        callbacks?.onUpdate?.(data);
      }
    });

    const enhancedCallbacks: StreamCallbacks = {
      onUpdate: (data) => {
        console.log(`📡 Received data: ${data.substring(0, 100)}...`);
        streamBuffer.append(data);
      },
      onError: (error) => {
        console.log(`❌ Error received: ${error}`);
        callbacks?.onError?.(error);
      },
      onComplete: (response) => {
        console.log(`📄 Final stdout: ${response.stdout.substring(0, 200)}...`);
        console.log(`📄 Final stderr: ${response.stderr.substring(0, 200)}...`);
        streamBuffer.flush();
        callbacks?.onComplete?.(response);
      },
    };

    const result = await sandbox.executeCommand(command, enhancedCallbacks);
    
    console.log(`✅ Command completed with exit code: ${result.exitCode}`);
    
    return result;
  }

  // Execute arbitrary commands (following VibeKit pattern)
  async executeCommand(
    command: string,
    callbacks?: StreamCallbacks,
    background: boolean = false
  ): Promise<ClaudeResponse> {
    const sandbox = await this.getSandbox();
    const fullCommand = `cd ${this.config.workingDirectory} && ${command}`;
    
    console.log(`⚡ Executing command: ${command}`);
    
    return await sandbox.executeCommand(fullCommand, callbacks, background);
  }

  // Cleanup
  async destroy(): Promise<void> {
    if (this.sandboxInstance) {
      console.log("🧹 Cleaning up sandbox...");
      await this.sandboxInstance.kill();
      this.sandboxInstance = undefined;
      console.log("✅ Sandbox destroyed");
    }
  }

  // Get sandbox info
  getSandboxId(): string | undefined {
    return this.sandboxInstance?.sandboxId;
  }

  async getHost(port: number): Promise<string | undefined> {
    if (this.sandboxInstance) {
      return await this.sandboxInstance.getHost(port);
    }
    return undefined;
  }
}

// Main usage example and CLI interface
async function main() {
  const config: ClaudeE2BConfig = {
    e2bApiKey: process.env.E2B_API_KEY || "",
    anthropicApiKey: process.env.ANTHROPIC_API_KEY || "",
    // Other config values will use defaults from environment variables
  };

  // Validate required environment variables
  if (!config.e2bApiKey) {
    console.error("❌ E2B_API_KEY environment variable is required");
    process.exit(1);
  }

  if (!config.anthropicApiKey) {
    console.error("❌ ANTHROPIC_API_KEY environment variable is required");
    process.exit(1);
  }

  const agent = new ClaudeE2BAgent(config);

  try {
    // First, test basic commands to ensure sandbox is working
    console.log("\n🧪 Testing basic commands...");
    await agent.executeCommand("whoami", {
      onUpdate: (output) => {
        console.log("🔍 Basic test output:", output.trim());
      },
      onComplete: (response) => {
        console.log(`✅ Basic test completed (exit code: ${response.exitCode})`);
      },
    });

    await agent.executeCommand("ls -la", {
      onUpdate: (output) => {
        console.log("📁 Directory listing:", output.trim());
      },
      onComplete: (response) => {
        console.log(`✅ Directory listing completed (exit code: ${response.exitCode})`);
      },
    });

    await agent.executeCommand("which claude", {
      onUpdate: (output) => {
        console.log("🔍 Claude location:", output.trim());
      },
      onComplete: (response) => {
        console.log(`✅ Claude location check completed (exit code: ${response.exitCode})`);
      },
    });

    await agent.executeCommand("claude --help", {
      onUpdate: (output) => {
        console.log("📖 Claude help:", output.trim());
      },
      onComplete: (response) => {
        console.log(`✅ Claude help completed (exit code: ${response.exitCode})`);
      },
    });

    // Example: Ask mode (research only, no file changes)
    console.log("\n🔍 Running in ASK mode...");
    await agent.generateCode(
      "What files are in this workspace and what do they contain?",
      "ask",
      {
        onUpdate: (message) => {
          process.stdout.write(message);
        },
        onError: (error) => {
          console.error("❌ Error:", error);
        },
        onComplete: (response) => {
          console.log(`\n✅ Ask mode completed (exit code: ${response.exitCode})`);
        },
      }
    );

    // Example: Code mode (can make changes)
    console.log("\n🛠️  Running in CODE mode...");
    await agent.generateCode(
      "Create a simple Hello World Python script and run it",
      "code",
      {
        onUpdate: (message) => {
          process.stdout.write(message);
        },
        onError: (error) => {
          console.error("❌ Error:", error);
        },
        onComplete: (response) => {
          console.log(`\n✅ Code mode completed (exit code: ${response.exitCode})`);
        },
      }
    );

    // Example: Direct command execution
    console.log("\n⚡ Running direct command...");
    await agent.executeCommand("ls -la", {
      onUpdate: (output) => {
        console.log("📄", output.trim());
      },
      onComplete: (response) => {
        console.log(`\n✅ Command completed (exit code: ${response.exitCode})`);
      },
    });

  } catch (error) {
    console.error("❌ Fatal error:", error);
  } finally {
    // Cleanup
    await agent.destroy();
  }
}

// Run main if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
} 