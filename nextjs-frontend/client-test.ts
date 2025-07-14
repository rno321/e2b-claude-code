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
      prompt: "whats the weather in tokyo",
      mode: "ask",
      history: [{role: "user", content: "whats the weather in tokyo"}],
      callbacks: {
        // Streaming callbacks
        onUpdate: (update) => {
          console.log(update);
        },
        onError: (error) => {
          console.error("Error:", error);
        },
      },
    });
    
    console.log(result);
  } catch (error) {
    console.error("Failed to generate code:", error);
  }
}

testVibeKit();