#!/usr/bin/env -S npx tsx

/**
 * Simple Daytona Sandbox Test
 * Creates a sandbox and runs a basic shell command
 * Reuses existing sandbox if available
 */

import { config } from "dotenv";
import { Daytona } from '@daytonaio/sdk';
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
  
  let sandbox: any = undefined;

  try {
    // Initialize Daytona client with API key if provided
    const daytonaConfig: any = {};
    if (process.env.DAYTONA_API_KEY) {
      daytonaConfig.apiKey = process.env.DAYTONA_API_KEY;
    }
    
    const daytona = new Daytona(daytonaConfig);

    // First, try to list sandboxes for info
    await listRunningSandboxes(daytona);

    // Check if we have a previous sandbox ID and try to connect
    const existingSandboxId = loadSandboxId();
    if (existingSandboxId) {
      sandbox = await connectToExistingSandbox(daytona, existingSandboxId);
      
      // If sandbox exists but is not running, try to start it
      if (sandbox && (sandbox.state === 'STOPPED' || sandbox.state === 'ARCHIVED')) {
        console.log(`🔄 Starting ${sandbox.state.toLowerCase()} sandbox: ${sandbox.id}`);
        await sandbox.start();
        console.log(`✅ Sandbox started successfully`);
      }
    }

    // If no existing sandbox or connection failed, create a new one
    if (!sandbox) {
      console.log("🆕 Creating new Daytona sandbox...");
      
      // Get Docker image from environment variables
      const dockerImage = process.env.DAYTONA_DOCKER_IMAGE || process.env.DOCKER_IMAGE || 'python:3.11-slim';
      console.log(`🐳 Using Docker image: ${dockerImage}`);
      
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
        const value = process.env[envVar];
        if (value) {
          sandboxEnvs[envVar] = value;
        }
      });

      console.log(`🔧 Passing ${Object.keys(sandboxEnvs).length} environment variables to sandbox`);

      // Prepare sandbox configuration
      const sandboxConfig: any = {
        image: dockerImage,
        envVars: sandboxEnvs,
        // Add registry authentication for private GHCR images
        registryAuth: {
          server: 'ghcr.io',
          username: process.env.GITHUB_USERNAME || 'your-github-username',
          password: process.env.GITHUB_TOKEN 
        }
      };

      // Add optional resource configuration if specified
      console.log(`🔍 Environment check - CPU: ${process.env.DAYTONA_CPU}, Memory: ${process.env.DAYTONA_MEMORY}, Disk: ${process.env.DAYTONA_DISK}`);
      if (process.env.DAYTONA_CPU || process.env.DAYTONA_MEMORY || process.env.DAYTONA_DISK) {
        sandboxConfig.resources = {};
        
        if (process.env.DAYTONA_CPU) {
          sandboxConfig.resources.cpu = parseInt(process.env.DAYTONA_CPU);
        }
        if (process.env.DAYTONA_MEMORY) {
          sandboxConfig.resources.memory = parseInt(process.env.DAYTONA_MEMORY);
        }
        if (process.env.DAYTONA_DISK) {
          sandboxConfig.resources.disk = parseInt(process.env.DAYTONA_DISK);
        }
        
        console.log(`💾 Using custom resources:`, sandboxConfig.resources);
        console.log(`🔍 Debug - CPU type:`, typeof sandboxConfig.resources.cpu, sandboxConfig.resources.cpu);
        console.log(`🔍 Debug - Memory type:`, typeof sandboxConfig.resources.memory, sandboxConfig.resources.memory);
        console.log(`🔍 Debug - Disk type:`, typeof sandboxConfig.resources.disk, sandboxConfig.resources.disk);
      }

      // Add auto-stop configuration if specified
      if (process.env.DAYTONA_AUTO_STOP) {
        sandboxConfig.autoStop = parseInt(process.env.DAYTONA_AUTO_STOP);
        console.log(`⏰ Auto-stop configured: ${sandboxConfig.autoStop} minutes`);
      }

      // Create sandbox
      sandbox = await daytona.create(sandboxConfig);

      // Save the new sandbox ID
      saveSandboxId(sandbox.id);
      console.log(`💾 Saved sandbox ID: ${sandbox.id}`);

      // Check if startup script exists before trying to run it
      console.log(`🔧 Checking for startup script...`);
      
      try {
        const checkResult = await sandbox.process.executeCommand('ls -la /workspace/startup.sh');
        console.log(`📝 Startup script check result:`, checkResult.result);
        
        if (checkResult.exitCode === 0) {
          console.log(`🔧 Running startup script...`);
          const startupResult = await sandbox.process.executeCommand('bash /workspace/startup.sh');
          console.log(`✅ Startup script result:`, startupResult.result);
        } else {
          console.log(`📍 Startup script not found, continuing without it`);
        }
      } catch (error) {
        console.log(`⚠️  Startup script check/execution failed: ${error}`);
        console.log(`📍 Continuing without startup script - this is likely okay`);
      }

      // Wait a moment for the sandbox to fully initialize
      console.log(`⏳ Waiting for sandbox to fully initialize...`);
      await new Promise(resolve => setTimeout(resolve, 5000));

    } else {
      console.log(`♻️  Reusing existing sandbox: ${sandbox.id}`);
    }

    const command = "ls -la";
    console.log(`✅ Using sandbox: ${sandbox.id}`);
    console.log(`📁 Running '${command}' command...`);
    console.log("=".repeat(40));

    // Run command in the sandbox
    const result = await sandbox.process.executeCommand(command);

    console.log("=".repeat(40));
    console.log(`✅ Command result:`, result.result);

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