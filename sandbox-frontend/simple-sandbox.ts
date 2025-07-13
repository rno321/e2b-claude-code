#!/usr/bin/env -S npx tsx

/**
 * Simple E2B Sandbox Test
 * Creates a sandbox and runs a basic ls command
 * Reuses existing sandbox if available
 */

import { config } from "dotenv";
import { Sandbox } from "@e2b/code-interpreter";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

// Load environment variables
config();

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SANDBOX_ID_FILE = join(__dirname, '.sandbox-id.txt');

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

async function checkSandboxExists(sandboxId: string): Promise<boolean> {
  try {
    console.log(`🔍 Checking if sandbox exists: ${sandboxId}`);
    // For now, assume sandbox doesn't exist since we can't easily check
    // In a real implementation, you'd call E2B API to check if sandbox is running
    return false;
  } catch (error) {
    console.log(`❌ Failed to check sandbox: ${error}`);
    return false;
  }
}

async function main() {
  console.log("🚀 Getting or creating E2B sandbox...");
  
  // Hardcoded template ID from e2b.toml
  const TEMPLATE_ID = process.env.E2B_TEMPLATE_ID; // claude-prefect-sandbox
  
  const E2B_API_KEY = process.env.E2B_API_KEY;
  
  if (!E2B_API_KEY) {
    console.error("❌ E2B_API_KEY environment variable is required");
    console.error("   Add it to your .env file");
    process.exit(1);
  }

  let sandbox: Sandbox | undefined;

  try {
    // Check if we have a previous sandbox ID
    const existingSandboxId = loadSandboxId();
    if (existingSandboxId) {
      const exists = await checkSandboxExists(existingSandboxId);
      if (exists) {
        console.log(`♻️  Would reuse existing sandbox: ${existingSandboxId}`);
        // For now, we'll still create a new one since connecting is complex
      }
    }

    // Create a new sandbox with longer timeout
    console.log("🆕 Creating new E2B sandbox...");
    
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
    sandbox = await Sandbox.create(TEMPLATE_ID, {
      apiKey: E2B_API_KEY,
      timeoutMs: 1800000, // 30 minutes (longer timeout)
      envs: sandboxEnvs,
    });

    // Save the new sandbox ID
    saveSandboxId(sandbox.sandboxId);
    console.log(`💾 Saved sandbox ID: ${sandbox.sandboxId}`);
    console.log(`⏰ Sandbox will stay alive for 30 minutes`);

    const command = "claude auth status";
    console.log(`✅ Using sandbox: ${sandbox.sandboxId}`);
    console.log(`📁 Running '${command}' command...`);
    console.log("=".repeat(40));

    // Run ls command in /workspace only
    const result = await sandbox.commands.run(command, {
      onStdout: (data) => {
        process.stdout.write(data);
      },
      onStderr: (data) => {
        process.stderr.write(data);
      },
    });

    console.log("=".repeat(40));
    console.log(`✅ Command completed with exit code: ${result.exitCode}`);

  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    // Keep sandbox running - no cleanup
    if (sandbox) {
      console.log(`\n🔄 Sandbox is still running: ${sandbox.sandboxId}`);
      console.log("💡 You can manually terminate it later or it will auto-timeout");
    }
  }
}

// Run the script
main().catch(console.error); 