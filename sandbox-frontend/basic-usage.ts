#!/usr/bin/env -S npx tsx

/**
 * Basic usage example for Claude E2B Integration
 * Shows how to use the ClaudeE2BAgent for different scenarios
 */

import { ClaudeE2BAgent, ClaudeE2BConfig } from "../claude-e2b.js";

async function basicExample() {
  const config: ClaudeE2BConfig = {
    e2bApiKey: process.env.E2B_API_KEY || "",
    anthropicApiKey: process.env.ANTHROPIC_API_KEY || "",
    model: "claude-sonnet-4-20250514",
    workingDirectory: "/workspace",
  };

  // Validate environment variables
  if (!config.e2bApiKey || !config.anthropicApiKey) {
    console.error("❌ Missing required environment variables:");
    console.error("   E2B_API_KEY:", config.e2bApiKey ? "✅ Set" : "❌ Missing");
    console.error("   ANTHROPIC_API_KEY:", config.anthropicApiKey ? "✅ Set" : "❌ Missing");
    process.exit(1);
  }

  const agent = new ClaudeE2BAgent(config);

  try {
    console.log("🎯 Example 1: Research mode (ask)");
    console.log("=" * 50);
    
    await agent.generateCode(
      "Analyze this workspace. What type of project is this and what are the main files?",
      "ask",
      {
        onUpdate: (content) => process.stdout.write(content),
        onError: (error) => console.error("Error:", error),
        onComplete: (result) => console.log(`\n✅ Completed with exit code: ${result.exitCode}\n`)
      }
    );

    console.log("🛠️  Example 2: Code generation mode");
    console.log("=" * 50);
    
    await agent.generateCode(
      "Create a simple Node.js Express server that serves 'Hello, World!' on port 3000. Include proper error handling and logging.",
      "code",
      {
        onUpdate: (content) => process.stdout.write(content),
        onError: (error) => console.error("Error:", error),
        onComplete: (result) => console.log(`\n✅ Completed with exit code: ${result.exitCode}\n`)
      }
    );

    console.log("⚡ Example 3: Direct command execution");
    console.log("=" * 50);
    
    await agent.executeCommand("find . -name '*.js' -o -name '*.ts' | head -10", {
      onUpdate: (output) => console.log("📄", output.trim()),
      onComplete: (result) => console.log(`\n✅ Command completed with exit code: ${result.exitCode}\n`)
    });

    console.log("🔄 Example 4: Multiple interactions");
    console.log("=" * 50);
    
    // First, create a file
    await agent.generateCode(
      "Create a simple Python calculator script that can add, subtract, multiply, and divide two numbers",
      "code",
      {
        onUpdate: (content) => process.stdout.write(content),
      }
    );

    // Then run it
    await agent.executeCommand("python calculator.py", {
      onUpdate: (output) => console.log("🐍", output.trim()),
      onError: (error) => console.log("⚠️ ", error.trim()),
    });

    // Get sandbox info
    console.log(`\n📋 Sandbox ID: ${agent.getSandboxId()}`);
    
    // Try to get a host URL (if running a server)
    const hostUrl = await agent.getHost(3000);
    if (hostUrl) {
      console.log(`🌐 Host URL for port 3000: ${hostUrl}`);
    }

  } catch (error) {
    console.error("❌ Fatal error:", error);
  } finally {
    // Always clean up
    await agent.destroy();
    console.log("🏁 Example completed!");
  }
}

// Interactive mode example
async function interactiveExample() {
  const readline = await import('readline');
  
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const config: ClaudeE2BConfig = {
    e2bApiKey: process.env.E2B_API_KEY || "",
    anthropicApiKey: process.env.ANTHROPIC_API_KEY || "",
  };

  const agent = new ClaudeE2BAgent(config);

  console.log("🎮 Interactive Claude E2B Session");
  console.log("Type 'ask:' for research mode, 'code:' for coding mode, 'cmd:' for direct commands");
  console.log("Type 'exit' to quit\n");

  const askQuestion = () => {
    rl.question("🤖 > ", async (input) => {
      if (input.toLowerCase() === 'exit') {
        await agent.destroy();
        rl.close();
        return;
      }

      try {
        if (input.startsWith('ask:')) {
          const prompt = input.slice(4).trim();
          await agent.generateCode(prompt, "ask", {
            onUpdate: (content) => process.stdout.write(content),
            onComplete: () => {
              console.log("\n");
              askQuestion();
            }
          });
        } else if (input.startsWith('code:')) {
          const prompt = input.slice(5).trim();
          await agent.generateCode(prompt, "code", {
            onUpdate: (content) => process.stdout.write(content),
            onComplete: () => {
              console.log("\n");
              askQuestion();
            }
          });
        } else if (input.startsWith('cmd:')) {
          const command = input.slice(4).trim();
          await agent.executeCommand(command, {
            onUpdate: (output) => process.stdout.write(output),
            onComplete: () => {
              console.log("\n");
              askQuestion();
            }
          });
        } else {
          // Default to code mode
          await agent.generateCode(input, "code", {
            onUpdate: (content) => process.stdout.write(content),
            onComplete: () => {
              console.log("\n");
              askQuestion();
            }
          });
        }
      } catch (error) {
        console.error("❌ Error:", error);
        askQuestion();
      }
    });
  };

  askQuestion();
}

// Run the appropriate example based on command line args
const args = process.argv.slice(2);
if (args.includes('--interactive') || args.includes('-i')) {
  interactiveExample();
} else {
  basicExample();
} 