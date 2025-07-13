#!/usr/bin/env -S npx tsx

/**
 * Simple Fly.io Machine Test
 * Creates a machine and manages it similar to E2B sandboxes
 * Reuses existing machines if available
 */

import { config } from "dotenv";
import { createClient } from "fly-admin";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

// Load environment variables
config();

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const MACHINE_ID_FILE = join(__dirname, '.fly-machine-id.txt');

// Helper functions for machine ID management
function loadMachineId(): string | null {
  try {
    if (existsSync(MACHINE_ID_FILE)) {
      const machineId = readFileSync(MACHINE_ID_FILE, 'utf-8').trim();
      return machineId || null;
    }
  } catch (error) {
    console.log("⚠️  Could not load machine ID:", error);
  }
  return null;
}

function saveMachineId(machineId: string): void {
  try {
    writeFileSync(MACHINE_ID_FILE, machineId);
  } catch (error) {
    console.log("⚠️  Could not save machine ID:", error);
  }
}

async function connectToExistingMachine(fly: any, appName: string, machineId: string): Promise<any | null> {
  try {
    console.log(`🔍 Attempting to connect to existing machine: ${machineId}`);
    
    const machine = await fly.Machine.getMachine({ app_name: appName, machine_id: machineId });
    
    console.log(`✅ Successfully found existing machine: ${machineId}`);
    console.log(`📊 Machine state: ${machine.state}`);
    
    return machine;
  } catch (error) {
    console.log(`❌ Failed to connect to machine ${machineId}: ${error}`);
    return null;
  }
}

async function listRunningMachines(fly: any, appName: string): Promise<void> {
  try {
    console.log(`📋 Listing all machines for app: ${appName}...`);
    const machines = await fly.Machine.listMachines({ app_name: appName });
    
    if (machines.length === 0) {
      console.log(`📭 No machines found for app: ${appName}`);
    } else {
      console.log(`📝 Found ${machines.length} machine(s):`);
      machines.forEach((machine: any, index: number) => {
        console.log(`   ${index + 1}. ${machine.id} (${machine.state})`);
      });
    }
  } catch (error) {
    console.log(`⚠️  Could not list machines: ${error}`);
  }
}

async function startMachineIfStopped(fly: any, appName: string, machineId: string): Promise<void> {
  try {
    const machine = await fly.Machine.getMachine({ app_name: appName, machine_id: machineId });
    
    if (machine.state === 'stopped') {
      console.log(`🚀 Starting stopped machine: ${machineId}`);
      await fly.Machine.startMachine({ app_name: appName, machine_id: machineId });
      console.log(`✅ Machine started successfully`);
    } else {
      console.log(`ℹ️  Machine is already in state: ${machine.state}`);
    }
  } catch (error) {
    console.log(`⚠️  Could not start machine: ${error}`);
  }
}

async function stopMachine(fly: any, appName: string, machineId: string): Promise<void> {
  try {
    console.log(`🛑 Stopping machine: ${machineId}`);
    await fly.Machine.stopMachine({ app_name: appName, machine_id: machineId });
    console.log(`✅ Machine stopped successfully`);
  } catch (error) {
    console.log(`⚠️  Could not stop machine: ${error}`);
  }
}

async function deleteMachine(fly: any, appName: string, machineId: string): Promise<void> {
  try {
    console.log(`🗑️  Deleting machine: ${machineId}`);
    await fly.Machine.deleteMachine({ app_name: appName, machine_id: machineId });
    console.log(`✅ Machine deleted successfully`);
  } catch (error) {
    console.log(`⚠️  Could not delete machine: ${error}`);
  }
}

async function executeCommand(appName: string, machineId: string, command: string): Promise<void> {
  try {
    console.log(`🔧 Executing command on machine ${machineId}: ${command}`);
    
    // Use fly CLI to execute the command on the machine
    const { spawn } = await import('child_process');
    
    return new Promise((resolve, reject) => {
      const flyProcess = spawn('fly', [
        'ssh', 'console',
        '--app', appName,
        '--machine', machineId,
        '--command', command
      ], { 
        stdio: 'inherit',
        env: { ...process.env, FLY_API_TOKEN: process.env.FLY_API_TOKEN }
      });

      flyProcess.on('close', (code) => {
        if (code === 0) {
          console.log(`✅ Command executed successfully`);
          resolve();
        } else {
          console.log(`❌ Command failed with exit code: ${code}`);
          reject(new Error(`Command failed with exit code: ${code}`));
        }
      });

      flyProcess.on('error', (error) => {
        console.log(`❌ Failed to execute command: ${error}`);
        reject(error);
      });
    });
  } catch (error) {
    console.log(`⚠️  Could not execute command: ${error}`);
    throw error;
  }
}

async function executeCommandAlternative(appName: string, machineId: string, command: string): Promise<void> {
  try {
    console.log(`🔧 Executing command on machine ${machineId}: ${command}`);
    
    // Alternative: Use fly machine exec (if available)
    const { spawn } = await import('child_process');
    
    return new Promise((resolve, reject) => {
      const flyProcess = spawn('fly', [
        'machine', 'exec',
        '--app', appName,
        machineId,
        '--', 
        ...command.split(' ')
      ], { 
        stdio: 'inherit',
        env: { ...process.env, FLY_API_TOKEN: process.env.FLY_API_TOKEN }
      });

      flyProcess.on('close', (code) => {
        if (code === 0) {
          console.log(`✅ Command executed successfully`);
          resolve();
        } else {
          console.log(`❌ Command failed with exit code: ${code}`);
          reject(new Error(`Command failed with exit code: ${code}`));
        }
      });

      flyProcess.on('error', (error) => {
        console.log(`❌ Failed to execute command: ${error}`);
        reject(error);
      });
    });
  } catch (error) {
    console.log(`⚠️  Could not execute command: ${error}`);
    throw error;
  }
}

function showHelp() {
  console.log(`
🚀 Fly.io Machine Manager

Usage: tsx fly-sandbox.ts [action] [command]

Actions:
  create (default) - Create or reuse a machine
  list            - List all machines for the app
  stop            - Stop the current machine
  delete          - Delete the current machine
  exec <command>  - Execute a command on the current machine
  help            - Show this help message

Environment Variables:
  FLY_API_TOKEN    - Your Fly.io API token (required)
  FLY_APP_NAME     - Your Fly.io app name (default: claude-prefect-sandbox)
  DOCKER_IMAGE     - Docker image to use (default: python:3.11-slim)
  FLY_REGION       - Region to deploy to (default: ord)
  
  Plus all the variables passed to the machine:
  ANTHROPIC_API_KEY, GITHUB_PAT, PREFECT_API_KEY, etc.

Examples:
  tsx fly-sandbox.ts create
  tsx fly-sandbox.ts list
  tsx fly-sandbox.ts stop
  tsx fly-sandbox.ts delete
  tsx fly-sandbox.ts exec "gh auth status"
  tsx fly-sandbox.ts exec "pwd && ls -la"
`);
}

async function main() {
  const action = process.argv[2] || 'create';
  
  if (action === 'help' || action === '--help' || action === '-h') {
    showHelp();
    return;
  }
  
  console.log(`🚀 Fly.io Machine Manager - Action: ${action}`);
  
  const FLY_API_TOKEN = process.env.FLY_API_TOKEN;
  const FLY_APP_NAME = process.env.FLY_APP_NAME || 'claude-prefect-sandbox';
  
  if (!FLY_API_TOKEN) {
    console.error("❌ FLY_API_TOKEN environment variable is required");
    console.error("   Get it from: https://fly.io/app/tokens");
    console.error("   📖 See README-ENV-SETUP.md for complete setup instructions");
    process.exit(1);
  }

  if (!FLY_APP_NAME) {
    console.error("❌ FLY_APP_NAME environment variable is required");
    console.error("   This should be the name of your Fly.io app");
    process.exit(1);
  }

  // Create Fly client
  const fly = createClient(FLY_API_TOKEN);

  try {
    // Handle different actions
    switch (action) {
      case 'list':
        await listRunningMachines(fly, FLY_APP_NAME);
        break;
        
      case 'stop':
        const machineIdToStop = loadMachineId();
        if (machineIdToStop) {
          await stopMachine(fly, FLY_APP_NAME, machineIdToStop);
        } else {
          console.log("❌ No machine ID found to stop");
        }
        break;
        
      case 'delete':
        const machineIdToDelete = loadMachineId();
        if (machineIdToDelete) {
          await deleteMachine(fly, FLY_APP_NAME, machineIdToDelete);
          // Remove the saved machine ID since it's deleted
          saveMachineId('');
        } else {
          console.log("❌ No machine ID found to delete");
        }
        break;
        
      case 'exec':
        const command = process.argv.slice(3).join(' '); // Get everything after 'exec'
        if (!command) {
          console.log("❌ No command provided. Usage: tsx fly-sandbox.ts exec \"command\"");
          break;
        }
        
        const machineIdToExec = loadMachineId();
        if (machineIdToExec) {
          try {
            await executeCommand(FLY_APP_NAME, machineIdToExec, command);
          } catch (error) {
            console.log("⚠️  Primary execution method failed, trying alternative...");
            try {
              await executeCommandAlternative(FLY_APP_NAME, machineIdToExec, command);
            } catch (altError) {
              console.log("❌ Both execution methods failed");
            }
          }
        } else {
          console.log("❌ No machine ID found to execute command on");
          console.log("💡 Create a machine first with: tsx fly-sandbox.ts create");
        }
        break;
        
      case 'create':
      default:
        await createOrReuseMachine(fly, FLY_APP_NAME);
        break;
    }
    
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

async function createOrReuseMachine(fly: any, appName: string): Promise<void> {
  let machine: any;

  // First, list all running machines for info
  await listRunningMachines(fly, appName);

  // Check if we have a previous machine ID and try to connect
  const existingMachineId = loadMachineId();
  if (existingMachineId) {
    machine = await connectToExistingMachine(fly, appName, existingMachineId);
    
    if (machine) {
      // Start the machine if it's stopped
      await startMachineIfStopped(fly, appName, existingMachineId);
    }
  }

  // If no existing machine or connection failed, create a new one
  if (!machine) {
    console.log("🆕 Creating new Fly.io machine...");
    
    // Prepare environment variables to pass to the machine
    const envVars: Record<string, string> = {};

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
        envVars[envVar] = process.env[envVar]!;
      }
    });

    console.log(`🔧 Passing ${Object.keys(envVars).length} environment variables to machine`);

    // Create machine configuration
    const machineConfig = {
      app_name: appName,
      config: {
        image: process.env.DOCKER_IMAGE || "python:3.11-slim", // Use env var or default
        env: envVars,
        guest: {
          cpu_kind: "shared",
          cpus: 1,
          memory_mb: 1024 // Increased memory for better performance
        },
        restart: {
          policy: "no" // Don't restart automatically
        },
        auto_destroy: false, // Keep machine around for reuse
        // Add init command to run our startup script
        init: {
          cmd: ["/bin/bash", "-c", "if [ -f /workspace/startup.sh ]; then /workspace/startup.sh; else sleep infinity; fi"]
        }
      },
      region: process.env.FLY_REGION || "ord" // Default region, can be changed
    };

    // Create the machine
    machine = await fly.Machine.createMachine(machineConfig);

    // Save the new machine ID
    saveMachineId(machine.id);
    console.log(`💾 Saved machine ID: ${machine.id}`);
    console.log(`🌍 Machine created in region: ${machine.region}`);
  } else {
    console.log(`♻️  Reusing existing machine: ${machine.id}`);
  }

  console.log(`✅ Using machine: ${machine.id}`);
  console.log(`📊 Machine state: ${machine.state}`);
  console.log(`🌍 Machine region: ${machine.region}`);

  console.log(`ℹ️  Machine is ready for use`);
  console.log(`✅ Command execution is available via Fly CLI`);
  console.log(`💡 Execute commands with: tsx fly-sandbox.ts exec "your-command"`);
  
  console.log(`\n🔄 Machine is still running: ${machine.id}`);
  console.log("💡 You can manually stop it later or it will auto-timeout based on your app settings");
}

// Run the script
main().catch(console.error); 