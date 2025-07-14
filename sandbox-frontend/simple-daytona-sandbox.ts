#!/usr/bin/env -S npx tsx

/**
 * Simple Daytona Sandbox Test
 * Creates a sandbox using pre-configured snapshots from Daytona dashboard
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
      console.log(`📊 Sandbox state: ${sandbox.state}`);
      console.log(`🆔 Returned sandbox ID: ${sandbox.id}`);
      
      // CRITICAL: Validate that we got the sandbox we actually requested
      if (sandbox.id !== sandboxId) {
        console.log(`❌ SANDBOX ID MISMATCH!`);
        console.log(`   🎯 Requested: ${sandboxId}`);
        console.log(`   📦 Received:  ${sandbox.id}`);
        console.log(`🗑️  This saved sandbox ID is invalid - clearing it`);
        return null;
      }
      
      console.log(`✅ Successfully connected to correct sandbox: ${sandboxId}`);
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

async function restartSandbox(sandbox: any): Promise<any> {
  try {
    console.log(`🔄 Starting sandbox: ${sandbox.id}`);
    await sandbox.start();
    console.log(`✅ Sandbox start command executed`);
    
    // Wait for sandbox to fully start
    console.log(`⏳ Waiting for sandbox to fully initialize...`);
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Test responsiveness
    console.log(`🧪 Testing sandbox after start...`);
    await sandbox.process.executeCommand('echo "sandbox ready after start"');
    console.log(`✅ Sandbox is now running and responsive`);
    
    return sandbox;
    
  } catch (error) {
    console.log(`❌ Failed to start sandbox: ${error}`);
    console.log(`🆕 Sandbox restart failed, will create new one`);
    return null;
  }
}

async function checkSnapshotExists(daytona: Daytona, snapshotName: string): Promise<boolean> {
  try {
    console.log(`🔍 Checking if snapshot '${snapshotName}' exists...`);
    
    // Try multiple methods to find the snapshot
    try {
      // Method 1: Try findOne
      const snapshot = await daytona.snapshot.findOne(snapshotName);
      if (snapshot && snapshot.state === 'ACTIVE') {
        console.log(`✅ Snapshot '${snapshotName}' exists and is active`);
        return true;
      } else if (snapshot) {
        console.log(`⏳ Snapshot '${snapshotName}' exists but state is: ${snapshot.state}`);
        return snapshot.state === 'ACTIVE';
      }
    } catch (error) {
      console.log(`⚠️  findOne method failed, trying alternative approach...`);
    }
    
    // Method 2: Try to use it directly and let Daytona validate
    console.log(`💡 Proceeding with snapshot '${snapshotName}' - Daytona will validate during sandbox creation`);
    return true;
    
  } catch (error) {
    console.log(`❌ Error checking snapshot '${snapshotName}': ${error}`);
    console.log(`💡 Will proceed anyway - snapshot validation will happen during sandbox creation`);
    return true;
  }
}

async function main() {
  console.log("🚀 Getting or creating Daytona sandbox using snapshots...");
  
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
      console.log(`💾 Found saved sandbox ID: ${existingSandboxId}`);
      sandbox = await connectToExistingSandbox(daytona, existingSandboxId);
      
      // If sandbox exists, check its state and handle accordingly
      if (sandbox) {
        console.log(`🔍 Analyzing sandbox state: ${sandbox.state}`);
        
        // Define valid running states (case-insensitive)
        const runningStates = ['running', 'started'];
        const isRunning = runningStates.includes(sandbox.state.toLowerCase());
        
        if (isRunning) {
          console.log(`✅ Sandbox is already running (state: ${sandbox.state})`);
          
          // Test responsiveness
          try {
            console.log(`🧪 Testing sandbox responsiveness...`);
            await sandbox.process.executeCommand('echo "sandbox ready"');
            console.log(`✅ Sandbox is running and responsive`);
          } catch (testError) {
            console.log(`❌ Sandbox not responsive: ${testError}`);
            console.log(`🔄 Attempting to restart sandbox...`);
            sandbox = await restartSandbox(sandbox);
          }
        } else {
          console.log(`🔄 Sandbox is not running (state: ${sandbox.state}), attempting to start...`);
          sandbox = await restartSandbox(sandbox);
        }
      } else {
        console.log(`❌ Could not connect to saved sandbox ${existingSandboxId}`);
        console.log(`🗑️  Clearing invalid sandbox ID from storage`);
        // Clear the invalid sandbox ID
        try {
          writeFileSync(SANDBOX_ID_FILE, '');
        } catch (error) {
          console.log("⚠️  Could not clear sandbox ID file");
        }
      }
    } else {
      console.log(`📝 No existing sandbox ID found`);
    }

    // If no existing sandbox or connection failed, create a new one
    if (!sandbox) {
      console.log("🆕 Creating new Daytona sandbox from snapshot...");
      
      // Get snapshot name from environment variables
      const snapshotName = process.env.DAYTONA_SNAPSHOT_NAME || process.env.SNAPSHOT_NAME || 'default-snapshot';
      
      console.log(`📦 Using snapshot: ${snapshotName}`);
      
      // Check that the snapshot exists and is ready
      const snapshotReady = await checkSnapshotExists(daytona, snapshotName);
      if (!snapshotReady) {
        throw new Error(`Snapshot '${snapshotName}' is not ready. Please create/configure it in Daytona dashboard first.`);
      }
      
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

      // Prepare sandbox configuration using snapshot
      const sandboxConfig: any = {
        snapshot: snapshotName,
        envVars: sandboxEnvs,
      };

      // Add auto-stop configuration if specified
      if (process.env.DAYTONA_AUTO_STOP) {
        sandboxConfig.autoStop = parseInt(process.env.DAYTONA_AUTO_STOP);
        console.log(`⏰ Auto-stop configured: ${sandboxConfig.autoStop} minutes`);
      }

      // Create sandbox from snapshot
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

    // Final validation before using sandbox
    if (!sandbox || !sandbox.id) {
      throw new Error("No valid sandbox available to run commands");
    }

    const command = "ls -la";
    console.log(`\n🎯 SANDBOX SUMMARY:`);
    console.log(`   🆔 ID: ${sandbox.id}`);
    console.log(`   📊 State: ${sandbox.state}`);
    console.log(`   📁 Running command: '${command}'`);
    console.log("=".repeat(50));

    // Run command in the sandbox
    const result = await sandbox.process.executeCommand(command);

    console.log("=".repeat(50));
    console.log(`✅ Command executed successfully on sandbox: ${sandbox.id}`);
    console.log(`📄 Command result:`);
    console.log(result.result);

  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    // Keep sandbox running - no cleanup
    if (sandbox && sandbox.id) {
      console.log(`\n🔄 SANDBOX STATUS:`);
      console.log(`   🆔 ID: ${sandbox.id}`);
      console.log(`   📊 State: ${sandbox.state}`);
      console.log(`   ✅ Status: Still running`);
      console.log(`💡 You can manually stop it later or it will auto-timeout`);
      
      // Save the current sandbox ID for next run
      saveSandboxId(sandbox.id);
      console.log(`💾 Sandbox ID saved for next run`);
      
      // Get the root directory for reference
      try {
        const rootDir = await sandbox.getUserRootDir();
        console.log(`📂 Root directory: ${rootDir}`);
      } catch (error) {
        console.log("📂 Could not get root directory information");
      }
    } else {
      console.log(`\n❌ No sandbox available for status check`);
    }
  }
}

// Run the script
main().catch(console.error); 