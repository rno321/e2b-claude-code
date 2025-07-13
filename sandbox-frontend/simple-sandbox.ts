#!/usr/bin/env -S npx tsx

/**
 * Simple E2B Sandbox Test
 * Creates a sandbox and runs a basic ls command
 */

import { config } from "dotenv";
import { Sandbox } from "@e2b/code-interpreter";

// Load environment variables
config();

async function main() {
  console.log("🚀 Creating E2B sandbox...");
  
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

    // Create sandbox
    sandbox = await Sandbox.create(TEMPLATE_ID, {
      apiKey: E2B_API_KEY,
      timeoutMs: 300000, // 5 minutes
      envs: sandboxEnvs,
    });

    const command = "claude --help";
    console.log(`✅ Sandbox created: ${sandbox.sandboxId}`);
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