import { VibeKit, VibeConfig } from "@vibe-kit/sdk";
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const config: VibeConfig = {
  agent: {
    type: "claude",
    model: {
      apiKey:
        process.env.ANTHROPIC_API_KEY,
    },
  },
  environment: {
    daytona: {
      // Required E2B API key
      apiKey: process.env.DAYTONA_API_KEY,
      image: "superagentai/vibekit-claude:1.0",
      serverUrl: "https://app.daytona.io/api"
    },
  },
//   github: {
//     token: process.env.GITHUB_TOKEN,
//     repository: "superagent-ai/vibekit",
//   },
  sandbox: {
    provider: "daytona",
  },
};

const vibeKit = new VibeKit(config);

async function testVibeKit() {
  try {
    const result = await vibeKit.generateCode({
      prompt: "create a simple web app that displays a list of users",
      mode: "code",
      // Remove the duplicate prompt from history - history should contain previous conversation
      // history: [{role: "user", content: "whats the weather in tokyo"}],
      callbacks: {
        // Streaming callbacks
        onUpdate: (update) => {
          console.log("Streaming update:", update);
        },
        onError: (error) => {
          console.error("Streaming error:", error);
        },
      },
    });
    
    console.log("Final response:", result);
  } catch (error) {
    console.error("Failed to generate code:", error);
  }
}

testVibeKit();