#!/usr/bin/env -S npx tsx

/**
 * Simple Daytona Sandbox Test
 * Creates a sandbox and runs a basic shell command
 * Reuses existing sandbox if available
 */

import { config } from "dotenv";
import { Daytona } from "@daytonaio/sdk";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

// Load environment variables
config();

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SANDBOX_ID_FILE = join(__dirname, '.daytona-sandbox-id.txt');

// Helper functions for sandbox ID management
function loadSandboxId(): string | null {
  try {
    if (existsSync(SANDBOX_ID_FILE)) {
      const sandboxId = readFileSync(SANDBOX_ID_FILE, 'utf-8').trim();
      return sandboxId || null;
    }
  } catch (error) {
    console.log("⚠️  Could not load sandbox ID:", error);
  }
  return null;
}

function saveSandboxId(sandboxId: string): void {
  try {
    writeFileSync(SANDBOX_ID_FILE, sandboxId);
  } catch (error) {
    console.log("⚠️  Could not save sandbox ID:", error);
  }
}

async function connectToExistingSandbox(daytona: Daytona, sandboxId: string) {
  try {
    console.log(`🔍 Attempting to connect to existing sandbox: ${sandboxId}`);
    
    // Use Daytona SDK to connect to existing sandbox
    const sandbox = await daytona.findOne(sandboxId);
    
    if (sandbox) {
      console.log(`✅ Successfully connected to existing sandbox: ${sandboxId}`);
      return sandbox;
    } else {
      console.log(`❌ Sandbox ${sandboxId} not found or not accessible`);
      return null;
    }
  } catch (error) {
    console.log(`❌ Failed to connect to sandbox ${sandboxId}: ${error}`);
    return null;
  }
}

async function listRunningSandboxes(daytona: Daytona): Promise<void> {
  try {
    console.log(`📋 Listing sandboxes...`);
    
    // Note: Daytona SDK might not have a direct list method
    // This is a placeholder - you might need to implement this differently
    // or manage sandbox IDs locally
    console.log(`📝 Sandbox listing through Daytona SDK may not be directly available`);
    console.log(`💡 Consider managing sandbox IDs locally for better tracking`);
    
  } catch (error) {
    console.log(`⚠️  Could not list sandboxes: ${error}`);
  }
}

async function main() {
  console.log("🚀 Getting or creating Daytona sandbox...");
  
  const DAYTONA_API_KEY = process.env.DAYTONA_API_KEY;
  const DAYTONA_SERVER_URL = process.env.DAYTONA_SERVER_URL || "https://app.daytona.io/api";
  
  if (!DAYTONA_API_KEY) {
    console.error("❌ DAYTONA_API_KEY environment variable is required");
    console.error("   Add it to your .env file");
    process.exit(1);
  }

  let sandbox: any = undefined;

  try {
    // Initialize Daytona client
    const daytona = new Daytona({
      apiKey: DAYTONA_API_KEY,
      serverUrl: DAYTONA_SERVER_URL,
    });

    // First, try to list sandboxes for info
    await listRunningSandboxes(daytona);

    // Check if we have a previous sandbox ID and try to connect
    const existingSandboxId = loadSandboxId();
    if (existingSandboxId) {
      sandbox = await connectToExistingSandbox(daytona, existingSandboxId);
      
      // If sandbox exists but is stopped, try to start it
      if (sandbox && sandbox.state === 'STOPPED') {
        console.log(`🔄 Starting stopped sandbox: ${sandbox.id}`);
        await sandbox.start();
        console.log(`✅ Sandbox started successfully`);
      }
    }

    // If no existing sandbox or connection failed, create a new one
    if (!sandbox) {
      console.log("🆕 Creating new Daytona sandbox...");
      
      // Prepare environment variables to pass to the sandbox
      const sandboxEnvs: Record<string, string> = {};

      // Pass environment variables if they exist
      const envVarsToPass = [
        'ANTHROPIC_API_KEY',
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

      // Create sandbox with longer timeout so it stays alive between runs
      sandbox = await daytona.create({
        language: 'python',
        autoStopInterval: 1800, // 30 minutes (longer timeout)
        envs: sandboxEnvs,
        resources: {
          cpu: 2,
          memory: 4, // 4GB RAM
          disk: 10,  // 10GB disk
        },
      });

      // Save the new sandbox ID
      saveSandboxId(sandbox.id);
      console.log(`💾 Saved sandbox ID: ${sandbox.id}`);
      console.log(`⏰ Sandbox will stay alive for 30 minutes`);

      // Run the startup script to authenticate with GitHub and set up the environment
      console.log(`🔧 Running startup script to authenticate and set up environment...`);
      
      try {
        const startupResult = await sandbox.process.codeRun(
          '/workspace/startup.sh',
          { 
            language: 'bash',
            onStdout: (data: string) => {
              process.stdout.write(data);
            },
            onStderr: (data: string) => {
              process.stderr.write(data);
            },
          }
        );

        if (startupResult.exitCode !== 0) {
          console.error(`❌ Startup script failed with exit code: ${startupResult.exitCode}`);
          console.error(`Error output: ${startupResult.stderr}`);
        } else {
          console.log(`✅ Startup script completed successfully`);
        }
      } catch (error) {
        console.log(`⚠️  Startup script execution failed: ${error}`);
        console.log(`📍 This may be expected if /workspace/startup.sh doesn't exist yet`);
      }
    } else {
      console.log(`♻️  Reusing existing sandbox: ${sandbox.id}`);
    }

    const command = "echo '=== DEBUG INFO ===' && whoami && id && pwd && ls -la /workspace && echo '=== TESTING WRITE ===' && touch /workspace/test-write && echo 'Write test passed' || echo 'Write test failed' && echo '=== GH AUTH STATUS ===' && gh auth status";
    console.log(`✅ Using sandbox: ${sandbox.id}`);
    console.log(`📁 Running '${command}' command...`);
    console.log("=".repeat(40));

    // Run command in the sandbox
    const result = await sandbox.process.codeRun(command, {
      language: 'bash',
      onStdout: (data: string) => {
        process.stdout.write(data);
      },
      onStderr: (data: string) => {
        process.stderr.write(data);
      },
    });

    console.log("=".repeat(40));
    console.log(`✅ Command completed with exit code: ${result.exitCode}`);

    if (result.stdout) {
      console.log("📄 Command output:", result.stdout);
    }

    if (result.stderr && result.exitCode !== 0) {
      console.log("❌ Command error:", result.stderr);
    }

  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    // Keep sandbox running - no cleanup
    if (sandbox) {
      console.log(`\n🔄 Sandbox is still running: ${sandbox.id}`);
      console.log("💡 You can manually stop it later or it will auto-timeout");
      console.log(`🌐 Sandbox state: ${sandbox.state}`);
      
      // Get the root directory for reference
      try {
        const rootDir = await sandbox.getUserRootDir();
        console.log(`📂 Sandbox root directory: ${rootDir}`);
      } catch (error) {
        console.log("📂 Could not get root directory information");
      }
    }
  }
}

// Run the script
main().catch(console.error); 