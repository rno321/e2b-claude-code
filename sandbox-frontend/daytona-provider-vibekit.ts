import { Daytona, DaytonaConfig, Sandbox } from '@daytonaio/sdk';

// Interfaces that match the expected SandboxProvider pattern
interface SandboxCommandOptions {
  background?: boolean;
  onStdout?: (data: string) => void;
  onStderr?: (data: string) => void;
}

interface SandboxCommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

interface SandboxCommands {
  run: (command: string, options?: SandboxCommandOptions) => Promise<SandboxCommandResult>;
}

interface SandboxInstance {
  sandboxId: string;
  commands: SandboxCommands;
  kill(): Promise<void>;
  pause(): Promise<void>;
  getHost(port: number): Promise<string>;
}

interface SandboxConfig {
  apiKey?: string;
  serverUrl?: string;
  image?: string;
  snapshotName?: string;
  autoStop?: number;
}

interface SandboxProvider {
  create(config: SandboxConfig, envs?: Record<string, string>, agentType?: string): Promise<SandboxInstance>;
  resume(sandboxId: string, config: SandboxConfig): Promise<SandboxInstance>;
}

// Daytona implementation (exact copy of vibekit approach)
class DaytonaSandboxInstance implements SandboxInstance {
  constructor(
    private workspace: Sandbox, // Daytona workspace object
    private daytona: Daytona, // Daytona client
    public sandboxId: string,
    private envs?: Record<string, string> // Store environment variables
  ) {}

  get commands(): SandboxCommands {
    return {
      run: async (command: string, options?: SandboxCommandOptions) => {
        // Vibekit's exact approach: try to get existing session first
        let session;
        try {
          session = await this.workspace.process.getSession(this.sandboxId);
        } catch (error) {
          // Session doesn't exist, create new one
          await this.workspace.process.createSession(this.sandboxId);
          session = await this.workspace.process.getSession(this.sandboxId);
        }

        // Check if background execution is requested
        if (options?.background) {
          const response = await this.workspace.process.executeSessionCommand(
            session.sessionId,
            {
              command: command,
              runAsync: true, // run asynchronously for background execution
            },
            undefined // timeout - use default working directory
          );

          // Set up logging for the background command (fire-and-forget like vibekit)
          this.workspace.process.getSessionCommandLogs(
            session.sessionId,
            response.cmdId!,
            (chunk) => {
              // Clean the chunk like in simple-daytona-sandbox.ts
              const cleanChunk = chunk.replace(/\x00/g, '');
              options?.onStdout?.(cleanChunk);
            }
          );

          // Wait for the command to complete using vibekit's polling approach
          while (true) {
            const commandInfo = await this.workspace.process.getSessionCommand(
              session.sessionId,
              response.cmdId!
            );

            const exitCode = commandInfo.exitCode;
            if (exitCode !== null && exitCode !== undefined) {
              return {
                exitCode: exitCode,
                stdout: "Background command started successfully",
                stderr: "", // SessionExecuteResponse doesn't have stderr
              };
            }

            // Wait before checking again (vibekit uses 500ms)
            await new Promise((resolve) => setTimeout(resolve, 500));
          }
        }

        try {
          // Execute command synchronously
          const response = await this.workspace.process.executeSessionCommand(
            session.sessionId,
            {
              command: command,
              runAsync: false,
            },
            undefined // timeout - use default working directory
          );

          return {
            exitCode: response.exitCode || 0,
            stdout: response.output || "",
            stderr: "", // ExecuteResponse doesn't have stderr
          };
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          if (options?.onStderr) {
            options.onStderr(errorMessage);
          }
          return {
            exitCode: 1,
            stdout: "",
            stderr: errorMessage,
          };
        }
      },
    };
  }

  async kill(): Promise<void> {
    if (this.daytona && this.workspace) {
      await this.daytona.remove(this.workspace);
    }
  }

  async pause(): Promise<void> {
    // Daytona doesn't have a direct pause equivalent
    console.log(
      "Pause not directly supported for Daytona sandboxes - workspace remains active"
    );
  }

  async getHost(port: number): Promise<string> {
    const previewLink = await this.workspace.getPreviewLink(port);
    return previewLink.url;
  }
}

export class DaytonaSandboxProvider implements SandboxProvider {
  async create(
    config: SandboxConfig,
    envs?: Record<string, string>,
    agentType?: string
  ): Promise<SandboxInstance> {
    try {
      const daytonaConfig: DaytonaConfig = {
        apiKey: config.apiKey,
        apiUrl: config.serverUrl || "https://app.daytona.io",
      };

      const daytona = new Daytona(daytonaConfig);

      // Create workspace configuration
      const workspaceConfig: any = {
        envVars: envs || {},
      };

      // Use snapshot if specified (keeping your snapshot creation logic)
      if (config.snapshotName) {
        workspaceConfig.snapshot = config.snapshotName;
        console.log(`📦 Using snapshot: ${config.snapshotName}`);
      } else if (config.image) {
        // Fall back to image if no snapshot specified
        workspaceConfig.image = config.image;
      } else if (agentType) {
        // Use agent type to determine image as last resort
        workspaceConfig.image = getDockerImageFromAgentType(agentType);
      }

      // Add auto-stop configuration if specified
      if (config.autoStop) {
        workspaceConfig.autoStop = config.autoStop;
        console.log(`⏰ Auto-stop configured: ${config.autoStop} minutes`);
      }

      // Create workspace with snapshot or image
      const workspace = await daytona.create(workspaceConfig);

      // Create initial session using vibekit's approach
      await workspace.process.createSession(workspace.id);

      return new DaytonaSandboxInstance(workspace, daytona, workspace.id, envs);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes("Cannot resolve module")
      ) {
        throw new Error(
          "Daytona SDK not found. Please install @daytonaio/sdk: npm install @daytonaio/sdk"
        );
      }
      throw new Error(
        `Failed to create Daytona sandbox: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  async resume(
    sandboxId: string,
    config: SandboxConfig
  ): Promise<SandboxInstance> {
    try {
      const daytonaConfig: DaytonaConfig = {
        apiKey: config.apiKey,
        apiUrl: config.serverUrl || "https://app.daytona.io",
      };

      const daytona = new Daytona(daytonaConfig);

      // Resume workspace by ID (using findOne like in simple-daytona-sandbox.ts)
      const workspace = await daytona.findOne(sandboxId);
      
      if (!workspace) {
        throw new Error(`Sandbox ${sandboxId} not found`);
      }

      // Validate that we got the sandbox we requested (from simple-daytona-sandbox.ts)
      if (workspace.id !== sandboxId) {
        throw new Error(`Sandbox ID mismatch: requested ${sandboxId}, got ${workspace.id}`);
      }

      return new DaytonaSandboxInstance(
        workspace,
        daytona,
        sandboxId,
        undefined
      );
    } catch (error) {
      throw new Error(
        `Failed to resume Daytona sandbox: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }
}

// Helper function to get Docker image from agent type
function getDockerImageFromAgentType(agentType?: string): string {
  // This should match your actual agent type to image mapping
  switch (agentType) {
    case 'python':
      return 'python:3.11';
    case 'node':
      return 'node:20';
    case 'ubuntu':
    default:
      return 'ubuntu:22.04';
  }
} 