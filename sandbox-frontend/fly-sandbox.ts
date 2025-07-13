#!/usr/bin/env -S npx tsx

/**
 * Fly.io Machine Manager
 * Creates individual machines for each request similar to E2B sandboxes
 * Reuses existing machines if they're still running
 * Tracks multiple machine IDs for different sessions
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

const MACHINES_FILE = join(__dirname, '.fly-machines.json');

// Helper functions for machine ID management
interface MachineInfo {
  id: string;
  sessionId: string;
  createdAt: string;
  lastUsed: string;
}

function loadMachines(): Record<string, MachineInfo> {
  try {
    if (existsSync(MACHINES_FILE)) {
      const content = readFileSync(MACHINES_FILE, 'utf-8').trim();
      if (content && content !== '{}') {
        const parsed = JSON.parse(content);
        return parsed && typeof parsed === 'object' ? parsed : {};
      }
    }
  } catch (error) {
    console.log("⚠️  Could not load machines:", error);
  }
  return {};
}

function saveMachines(machines: Record<string, MachineInfo>): void {
  try {
    writeFileSync(MACHINES_FILE, JSON.stringify(machines, null, 2));
  } catch (error) {
    console.log("⚠️  Could not save machines:", error);
  }
}

function ensureMachinesFile(): void {
  try {
    if (!existsSync(MACHINES_FILE)) {
      console.log("📝 Creating machines tracking file...");
      writeFileSync(MACHINES_FILE, JSON.stringify({}, null, 2));
    }
  } catch (error) {
    console.log("⚠️  Could not create machines file:", error);
  }
}

function getMachineForSession(sessionId: string): string | null {
  const machines = loadMachines();
  const machine = machines[sessionId];
  if (machine) {
    // Update last used time
    machine.lastUsed = new Date().toISOString();
    saveMachines(machines);
    return machine.id;
  }
  return null;
}

function saveMachineForSession(sessionId: string, machineId: string): void {
  const machines = loadMachines();
  machines[sessionId] = {
    id: machineId,
    sessionId,
    createdAt: new Date().toISOString(),
    lastUsed: new Date().toISOString()
  };
  saveMachines(machines);
}

function removeMachineForSession(sessionId: string): void {
  const machines = loadMachines();
  delete machines[sessionId];
  saveMachines(machines);
}

function listSessions(): void {
  const machines = loadMachines();
  const sessions = Object.keys(machines);
  
  if (sessions.length === 0) {
    console.log("📭 No tracked sessions found");
    return;
  }
  
  console.log(`📋 Found ${sessions.length} tracked session(s):`);
  sessions.forEach((sessionId, index) => {
    const machine = machines[sessionId];
    console.log(`   ${index + 1}. Session: '${sessionId}'`);
    console.log(`      Machine ID: ${machine.id}`);
    console.log(`      Created: ${new Date(machine.createdAt).toLocaleString()}`);
    console.log(`      Last Used: ${new Date(machine.lastUsed).toLocaleString()}`);
    console.log();
  });
}

// Parse command line arguments for session ID
function parseSessionId(args: string[]): string {
  const sessionIndex = args.indexOf('--session');
  if (sessionIndex !== -1 && sessionIndex + 1 < args.length) {
    return args[sessionIndex + 1];
  }
  return 'default';
}

// Backwards compatibility - use default session if no session specified
function loadMachineId(): string | null {
  return getMachineForSession('default');
}

function saveMachineId(machineId: string): void {
  saveMachineForSession('default', machineId);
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

Usage: tsx fly-sandbox.ts [action] [command] [options]

Actions:
  create (default) - Create or reuse a machine for a session
  list            - List all machines for the app  
  stop            - Stop a machine for a session
  delete          - Delete a machine for a session
  exec <command>  - Execute a command on a machine for a session
  sessions        - List all tracked sessions and their machines
  help            - Show this help message

Options:
  --session <id>  - Session ID for machine isolation (default: 'default')

Environment Variables:
  FLY_API_TOKEN    - Your Fly.io API token (required)
  FLY_APP_NAME     - Your Fly.io app name (required)
  DOCKER_IMAGE     - Override Docker image (optional, auto-detected from app)
  FLY_REGION       - Region to deploy to (default: ord)
  
  Note: Secrets/environment variables should be set using:
  fly secrets set KEY=value --app your-app-name
  or use the ./set-fly-secrets.sh script

Examples:
  tsx fly-sandbox.ts create
  tsx fly-sandbox.ts create --session user123
  tsx fly-sandbox.ts list
  tsx fly-sandbox.ts stop --session user123
  tsx fly-sandbox.ts delete --session user123
  tsx fly-sandbox.ts exec "gh auth status" --session user123
  tsx fly-sandbox.ts exec "pwd && ls -la"
  tsx fly-sandbox.ts sessions
`);
}

async function main() {
  const action = process.argv[2] || 'create';
  const sessionId = parseSessionId(process.argv);
  
  if (action === 'help' || action === '--help' || action === '-h') {
    showHelp();
    return;
  }
  
  console.log(`🚀 Fly.io Machine Manager - Action: ${action} (session: ${sessionId})`);
  
  const FLY_API_TOKEN = process.env.FLY_API_TOKEN;
  const FLY_APP_NAME = process.env.FLY_APP_NAME;
  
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
        
      case 'sessions':
        listSessions();
        break;
        
      case 'stop':
        const machineIdToStop = getMachineForSession(sessionId);
        if (machineIdToStop) {
          await stopMachine(fly, FLY_APP_NAME, machineIdToStop);
        } else {
          console.log(`❌ No machine ID found for session '${sessionId}' to stop`);
        }
        break;
        
      case 'delete':
        const machineIdToDelete = getMachineForSession(sessionId);
        if (machineIdToDelete) {
          await deleteMachine(fly, FLY_APP_NAME, machineIdToDelete);
          // Remove the saved machine ID since it's deleted
          removeMachineForSession(sessionId);
          console.log(`🗑️  Removed machine tracking for session '${sessionId}'`);
        } else {
          console.log(`❌ No machine ID found for session '${sessionId}' to delete`);
        }
        break;
        
      case 'exec':
        // Filter out --session and its value from the command
        const allArgs = process.argv.slice(3);
        const sessionIndex = allArgs.indexOf('--session');
        let commandArgs = allArgs;
        if (sessionIndex !== -1) {
          commandArgs = [...allArgs.slice(0, sessionIndex), ...allArgs.slice(sessionIndex + 2)];
        }
        const command = commandArgs.join(' ');
        
        if (!command) {
          console.log("❌ No command provided. Usage: tsx fly-sandbox.ts exec \"command\" [--session sessionId]");
          break;
        }
        
        const machineIdToExec = getMachineForSession(sessionId);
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
          console.log(`❌ No machine ID found for session '${sessionId}' to execute command on`);
          console.log(`💡 Create a machine first with: tsx fly-sandbox.ts create --session ${sessionId}`);
        }
        break;
        
      case 'create':
      case 'connect': // backwards compatibility
      default:
        await createOrReuseMachine(fly, FLY_APP_NAME, sessionId);
        break;
    }
    
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

async function createOrReuseMachine(fly: any, appName: string, sessionId: string = 'default'): Promise<void> {
  let machine: any;

  // Ensure machines tracking file exists
  ensureMachinesFile();

  // First, list all running machines for info
  await listRunningMachines(fly, appName);

  // Check if we have a previous machine ID for this session and try to connect
  const existingMachineId = getMachineForSession(sessionId);
  if (existingMachineId) {
    machine = await connectToExistingMachine(fly, appName, existingMachineId);
    
    if (machine) {
      // Start the machine if it's stopped
      await startMachineIfStopped(fly, appName, existingMachineId);
      console.log(`♻️  Reusing existing machine for session '${sessionId}': ${machine.id}`);
    } else {
      console.log(`❌ Could not connect to saved machine ID for session '${sessionId}': ${existingMachineId}`);
      console.log(`🆕 Creating new machine for session '${sessionId}'...`);
      // Remove the invalid machine ID
      removeMachineForSession(sessionId);
    }
  }

  // If no existing machine or connection failed, create a new one
  if (!machine) {
    console.log(`🆕 Creating new machine from existing app '${appName}' for session '${sessionId}'...`);
    
    // Try to get existing machines to see what image they use
    let existingImage = process.env.DOCKER_IMAGE;
    try {
      console.log("🔍 Checking existing machines for image info...");
      const existingMachines = await fly.Machine.listMachines({ app_name: appName });
      if (existingMachines.length > 0) {
        // Use the image from the first existing machine
        existingImage = existingMachines[0].config?.image || existingImage;
        console.log(`📦 Found existing image: ${existingImage}`);
      }
    } catch (error) {
      console.log("⚠️  Could not fetch existing machines, using default image");
    }
    
    // Machine configuration with required fields
    const machineConfig = {
      app_name: appName,
      config: {
        // Use discovered image or fallback
        image: existingImage || "alpine:latest",
        
        // Basic guest configuration
        guest: {
          cpu_kind: "shared",
          cpus: 1,
          memory_mb: 512
        },
        
        // Let the Docker image run its default startup command/script
        // Don't override with init.cmd so the image's CMD/ENTRYPOINT runs
        
        // Don't restart automatically
        restart: {
          policy: "no"
        },
        
        // Keep the machine for reuse
        auto_destroy: false,
        
        // Basic environment (secrets will be inherited from app)
        env: {
          "SESSION_ID": sessionId
        }
      },
      region: process.env.FLY_REGION || "ord"
    };

    // Create the machine with proper configuration
    console.log("🔧 Creating machine with configuration...");
    machine = await fly.Machine.createMachine(machineConfig);

    // Save the new machine ID for this session
    saveMachineForSession(sessionId, machine.id);
    console.log(`💾 Saved machine ID for session '${sessionId}': ${machine.id}`);
    console.log(`🌍 Machine created in region: ${machine.region}`);
    
    // Wait for machine to be ready
    console.log("⏳ Waiting for machine to start...");
    await new Promise(resolve => setTimeout(resolve, 5000));
  }

  console.log(`✅ Using machine: ${machine.id} (session: ${sessionId})`);
  console.log(`📊 Machine state: ${machine.state}`);
  console.log(`🌍 Machine region: ${machine.region}`);

  console.log(`ℹ️  Machine is ready for use`);
  console.log(`✅ Command execution is available via Fly CLI`);
  console.log(`💡 Execute commands with: tsx fly-sandbox.ts exec "your-command" --session ${sessionId}`);
  
  console.log(`\n🔄 Machine is still running: ${machine.id}`);
  console.log("💡 You can manually stop it later or it will auto-timeout based on your app settings");
}

// Run the script
main().catch(console.error); 