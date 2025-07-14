#!/usr/bin/env node

/**
 * Test script for the VibeKit Chat API
 * Run with: node test-api.mjs
 */

import fetch from 'node-fetch';

const API_URL = 'http://localhost:3000';

// ANSI color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m'
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

async function testHealthCheck() {
  log('\n🔍 Testing Health Check...', colors.bright);
  try {
    const response = await fetch(`${API_URL}/api/chat`);
    const data = await response.json();
    log('✅ Health check passed:', colors.green);
    console.log(JSON.stringify(data, null, 2));
  } catch (error) {
    log('❌ Health check failed:', colors.red);
    console.error(error);
  }
}

async function testChatAPI(prompt, mode = 'code') {
  log(`\n💬 Testing Chat API (${mode} mode)...`, colors.bright);
  log(`Prompt: "${prompt}"`, colors.yellow);
  
  try {
    const response = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt, mode }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const reader = response.body;
    const decoder = new TextDecoder();
    let buffer = '';

    log('\n📡 Streaming response:', colors.blue);

    for await (const chunk of reader) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.trim()) {
          try {
            const event = JSON.parse(line);
            handleStreamEvent(event);
          } catch (e) {
            console.error('Failed to parse:', line);
          }
        }
      }
    }

    // Handle any remaining data
    if (buffer.trim()) {
      try {
        const event = JSON.parse(buffer);
        handleStreamEvent(event);
      } catch (e) {
        console.error('Failed to parse final buffer:', buffer);
      }
    }

  } catch (error) {
    log('❌ Chat API test failed:', colors.red);
    console.error(error);
  }
}

function handleStreamEvent(event) {
  switch (event.type) {
    case 'update':
      log('📝 Update:', colors.blue);
      console.log(JSON.stringify(event.data, null, 2));
      break;
    case 'error':
      log('❌ Error:', colors.red);
      console.log(event.error);
      break;
    case 'complete':
      log('✅ Complete:', colors.green);
      console.log(JSON.stringify(event.result, null, 2));
      break;
    default:
      console.log('Unknown event:', event);
  }
}

async function testSessionManagement() {
  log('\n🗄️  Testing Session Management...', colors.bright);
  
  const sessionId = `test_session_${Date.now()}`;
  
  // First, create a session by making a chat request
  try {
    log('Creating session...', colors.yellow);
    const chatResponse = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: 'Hello, this is a test session',
        mode: 'ask',
        sessionId
      }),
    });

    // Wait for the stream to complete
    for await (const chunk of chatResponse.body) {
      // Just consume the stream
    }

    // Now retrieve the session
    log('Retrieving session...', colors.yellow);
    const getResponse = await fetch(`${API_URL}/api/chat/session/${sessionId}`);
    
    if (getResponse.ok) {
      const data = await getResponse.json();
      log('✅ Session retrieved:', colors.green);
      console.log(JSON.stringify(data, null, 2));
    } else {
      log('❌ Failed to retrieve session', colors.red);
    }

    // Clear the session
    log('Clearing session...', colors.yellow);
    const deleteResponse = await fetch(`${API_URL}/api/chat/session/${sessionId}`, {
      method: 'DELETE'
    });
    
    if (deleteResponse.ok) {
      const data = await deleteResponse.json();
      log('✅ Session cleared:', colors.green);
      console.log(JSON.stringify(data, null, 2));
    } else {
      log('❌ Failed to clear session', colors.red);
    }

  } catch (error) {
    log('❌ Session management test failed:', colors.red);
    console.error(error);
  }
}

async function runAllTests() {
  log('\n🚀 Starting VibeKit Chat API Tests', colors.bright);
  log('================================', colors.bright);
  
  // Check if the server is running
  try {
    await fetch(`${API_URL}`);
  } catch (error) {
    log('\n❌ Server is not running!', colors.red);
    log('Please start the Next.js server with: pnpm dev', colors.yellow);
    process.exit(1);
  }

  // Run tests
  await testHealthCheck();
  await testChatAPI('Create a simple hello world function in JavaScript', 'code');
  await testChatAPI('What is the capital of France?', 'ask');
  await testSessionManagement();
  
  log('\n✨ All tests completed!', colors.bright);
}

// Run the tests
runAllTests().catch(console.error); 