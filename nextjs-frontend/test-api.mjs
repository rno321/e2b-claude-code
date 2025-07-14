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

async function testChatAPI(prompt) {
  log(`\n💬 Testing Chat API...`, colors.bright);
  log(`Prompt: "${prompt}"`, colors.yellow);
  
  try {
    const response = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          { role: 'user', content: prompt }
        ]
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${response.statusText}\n${errorText}`);
    }

    log('\n📡 Streaming response:', colors.blue);
    
    // Handle the streaming response
    const reader = response.body;
    const decoder = new TextDecoder();
    let responseText = '';

    for await (const chunk of reader) {
      const text = decoder.decode(chunk, { stream: true });
      responseText += text;
      process.stdout.write(text);
    }

    log('\n✅ Response completed!', colors.green);
    log(`Total response length: ${responseText.length} characters`, colors.yellow);

  } catch (error) {
    log('❌ Chat API test failed:', colors.red);
    console.error(error);
  }
}

async function testChatAPIWithMessages() {
  log(`\n💬 Testing Chat API with conversation history...`, colors.bright);
  
  try {
    const messages = [
      { role: 'user', content: 'Hello, my name is John' },
      { role: 'assistant', content: 'Hello John! Nice to meet you.' },
      { role: 'user', content: 'What is my name?' }
    ];

    log('Messages:', colors.yellow);
    console.log(JSON.stringify(messages, null, 2));

    const response = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ messages }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${response.statusText}\n${errorText}`);
    }

    log('\n📡 Streaming response:', colors.blue);
    
    const reader = response.body;
    const decoder = new TextDecoder();
    let responseText = '';

    for await (const chunk of reader) {
      const text = decoder.decode(chunk, { stream: true });
      responseText += text;
      process.stdout.write(text);
    }

    log('\n✅ Conversation test completed!', colors.green);

  } catch (error) {
    log('❌ Conversation test failed:', colors.red);
    console.error(error);
  }
}

async function testSessionManagement() {
  log('\n🗄️  Testing Session Management...', colors.bright);
  
  const sessionId = `test_session_${Date.now()}`;
  
  try {
    // Test retrieving non-existent session
    log('Testing non-existent session retrieval...', colors.yellow);
    const getResponse = await fetch(`${API_URL}/api/chat/session/${sessionId}`);
    
    if (getResponse.status === 404) {
      log('✅ Correctly returned 404 for non-existent session', colors.green);
    } else {
      log('❌ Expected 404 for non-existent session', colors.red);
    }

    // Test clearing non-existent session
    log('Testing session clearing...', colors.yellow);
    const deleteResponse = await fetch(`${API_URL}/api/chat/session/${sessionId}`, {
      method: 'DELETE'
    });
    
    if (deleteResponse.ok) {
      const data = await deleteResponse.json();
      log('✅ Session clearing works:', colors.green);
      console.log(JSON.stringify(data, null, 2));
    } else {
      log('❌ Failed to clear session', colors.red);
    }

  } catch (error) {
    log('❌ Session management test failed:', colors.red);
    console.error(error);
  }
}

async function testErrorHandling() {
  log('\n🚨 Testing Error Handling...', colors.bright);
  
  try {
    // Test with empty messages array
    log('Testing empty messages array...', colors.yellow);
    const response1 = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ messages: [] }),
    });
    
    if (response1.status === 400) {
      log('✅ Correctly rejected empty messages array', colors.green);
    } else {
      log('❌ Should reject empty messages array', colors.red);
    }

    // Test with no messages field
    log('Testing missing messages field...', colors.yellow);
    const response2 = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt: 'test' }),
    });
    
    if (response2.status === 400) {
      log('✅ Correctly rejected missing messages field', colors.green);
    } else {
      log('❌ Should reject missing messages field', colors.red);
    }

    // Test with invalid JSON
    log('Testing invalid JSON...', colors.yellow);
    const response3 = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: 'invalid json',
    });
    
    if (response3.status >= 400) {
      log('✅ Correctly rejected invalid JSON', colors.green);
    } else {
      log('❌ Should reject invalid JSON', colors.red);
    }

  } catch (error) {
    log('❌ Error handling test failed:', colors.red);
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
  await testChatAPI('Create a simple hello world function in JavaScript');
  await testChatAPI('What is the capital of France?');
  await testChatAPIWithMessages();
  await testSessionManagement();
  await testErrorHandling();
  
  log('\n✨ All tests completed!', colors.bright);
}

// Run the tests
runAllTests().catch(console.error); 