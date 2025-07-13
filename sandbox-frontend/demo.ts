#!/usr/bin/env -S npx tsx

/**
 * Demo script for Claude E2B Integration
 * Shows a quick example of how the implementation works
 */

import { ClaudeE2BAgent, ClaudeE2BConfig } from "./claude-e2b.js";

async function demo() {
  console.log("🎪 Claude E2B Integration Demo");
  console.log("=".repeat(40));
  
  // Check environment variables
  const config: ClaudeE2BConfig = {
    e2bApiKey: process.env.E2B_API_KEY || "",
    anthropicApiKey: process.env.ANTHROPIC_API_KEY || "",
    model: "claude-sonnet-4-20250514",
    workingDirectory: "/workspace",
  };

  if (!config.e2bApiKey || !config.anthropicApiKey) {
    console.log("⚠️  Demo requires API keys to be set in .env file");
    console.log("   Run: cp .env.example .env");
    console.log("   Then edit .env with your actual API keys");
    console.log("");
    console.log("🔧 Simulating demo without actual execution...");
    console.log("");
    
    // Show what the commands would look like
    console.log("📝 Command that would be generated:");
    console.log('cd /workspace && echo "Create a Hello World Python script" | claude -p --append-system-prompt "Do the necessary changes to the codebase based on the users input.\\nDon\'t ask any follow up questions." --output-format stream-json --verbose --allowedTools "Edit,Write,MultiEdit,Read,Bash" --model claude-sonnet-4-20250514');
    console.log("");
    
    console.log("🎯 Features demonstrated by this implementation:");
    console.log("   ✅ Direct Claude Code CLI execution (same as VibeKit)");
    console.log("   ✅ E2B cloud sandbox abstraction");
    console.log("   ✅ Real-time streaming with JSON parsing");
    console.log("   ✅ TypeScript with strong typing");
    console.log("   ✅ Ask/Code modes for different use cases");
    console.log("   ✅ Prompt escaping and command construction");
    console.log("   ✅ Error handling and cleanup");
    console.log("");
    
    console.log("📚 Architecture:");
    console.log("   Your App → ClaudeE2BAgent → E2B Sandbox → Claude Code CLI");
    console.log("");
    
    console.log("🔄 Comparison with your Docker CLI:");
    console.log("   Docker CLI: Host → Docker Container → Claude CLI");
    console.log("   E2B TypeScript: Host → E2B Cloud → Claude CLI");
    console.log("   VibeKit: Host → VibeKit → Provider → Claude CLI");
    console.log("");
    
    console.log("🎯 Use this implementation when you want:");
    console.log("   - TypeScript/Node.js integration");
    console.log("   - Cloud-based sandboxes (vs local Docker)");
    console.log("   - Simpler setup than full VibeKit");
    console.log("   - Same Claude Code functionality with abstractions");
    
    return;
  }

  const agent = new ClaudeE2BAgent(config);

  try {
    console.log("🚀 Creating E2B sandbox and running Claude...");
    console.log("");
    
    // Demo 1: Ask mode (research only)
    console.log("🔍 Demo 1: Research Mode (Ask)");
    console.log("-".repeat(30));
    
    await agent.generateCode(
      "What type of environment is this? List the key tools and languages available.",
      "ask",
      {
        onUpdate: (content) => {
          // Show streaming content in blue
          process.stdout.write(`\x1b[36m${content}\x1b[0m`);
        },
        onError: (error) => {
          console.error(`\x1b[31m❌ Error: ${error}\x1b[0m`);
        },
        onComplete: (result) => {
          console.log(`\n✅ Ask mode completed (exit code: ${result.exitCode})\n`);
        },
      }
    );

    // Demo 2: Code mode (can modify files)
    console.log("🛠️  Demo 2: Code Generation Mode");
    console.log("-".repeat(30));
    
    await agent.generateCode(
      "Create a simple 'Hello World' Python script called demo.py and run it to verify it works",
      "code",
      {
        onUpdate: (content) => {
          process.stdout.write(`\x1b[32m${content}\x1b[0m`);
        },
        onError: (error) => {
          console.error(`\x1b[31m❌ Error: ${error}\x1b[0m`);
        },
        onComplete: (result) => {
          console.log(`\n✅ Code mode completed (exit code: ${result.exitCode})\n`);
        },
      }
    );

    // Demo 3: Direct command execution
    console.log("⚡ Demo 3: Direct Command Execution");
    console.log("-".repeat(30));
    
    await agent.executeCommand("ls -la && echo '--- File contents ---' && cat demo.py", {
      onUpdate: (output) => {
        console.log(`\x1b[33m📄 ${output.trim()}\x1b[0m`);
      },
      onComplete: (result) => {
        console.log(`\n✅ Command completed (exit code: ${result.exitCode})\n`);
      },
    });

    // Show sandbox info
    console.log(`📋 Sandbox ID: ${agent.getSandboxId()}`);
    
    console.log("\n🎉 Demo completed successfully!");
    console.log("");
    console.log("💡 This shows the same Claude Code functionality as VibeKit");
    console.log("   but with a simpler, E2B-focused TypeScript implementation.");

  } catch (error) {
    console.error("❌ Demo failed:", error);
  } finally {
    // Cleanup
    await agent.destroy();
    console.log("🧹 Sandbox cleaned up");
  }
}

// Run demo
demo().catch(console.error); 