#!/usr/bin/env -S npx tsx

/**
 * Example usage of the Daytona provider with snapshot support
 */

import { DaytonaSandboxProvider } from './daytona-provider-vibekit';

async function main() {
  const provider = new DaytonaSandboxProvider();
  
  // Create a sandbox using a snapshot
  const sandbox = await provider.create(
    {
      apiKey: process.env.DAYTONA_API_KEY,
      serverUrl: 'https://app.daytona.io',
      snapshotName: 'default-snapshot', // Use your pre-configured snapshot
      autoStop: 30, // Auto-stop after 30 minutes
    },
    {
      // Pass environment variables to the sandbox
      ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || '',
      MCP_KEY: process.env.MCP_KEY || '',
      GITHUB_PAT: process.env.GITHUB_PAT || '',
    }
  );
  
  console.log(`✅ Created sandbox: ${sandbox.sandboxId}`);
  
  // Run a simple command
  const result = await sandbox.commands.run('echo "Hello from Daytona!"');
  console.log(`Command output: ${result.stdout}`);
  
  // Run a streaming command with real-time output
  await sandbox.commands.run('ls -la', {
    onStdout: (data) => {
      console.log(`📄 ${data}`);
    },
    onStderr: (data) => {
      console.error(`❌ ${data}`);
    }
  });
  
  // Run a background command
  await sandbox.commands.run('python -m http.server 8000', {
    background: true,
    onStdout: (data) => {
      console.log(`🌐 Server: ${data}`);
    }
  });
  
  // Get preview URL for a port
  const previewUrl = await sandbox.getHost(8000);
  console.log(`🔗 Preview URL: ${previewUrl}`);
  
  // Resume an existing sandbox
  const resumedSandbox = await provider.resume(sandbox.sandboxId, {
    apiKey: process.env.DAYTONA_API_KEY,
  });
  console.log(`♻️ Resumed sandbox: ${resumedSandbox.sandboxId}`);
}

main().catch(console.error); 