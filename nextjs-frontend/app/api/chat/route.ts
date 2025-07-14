import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Handle Vercel AI SDK format (messages array)
    if (!body.messages || !Array.isArray(body.messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      );
    }

    const messages = body.messages;
    const lastMessage = messages[messages.length - 1];
    const prompt = lastMessage?.content || '';

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }

    // Create a streaming response that simulates Claude's response
    const stream = new TransformStream();
    const writer = stream.writable.getWriter();
    const encoder = new TextEncoder();

    // Simulate streaming response
    const simulateResponse = async () => {
      try {
        // Simulate Claude's response
        const response = `I understand you're asking about: "${prompt}"

This is a demonstration of the chat interface connected to your VibeKit API. The interface is working correctly and can:

🤖 **Receive your messages** - Your input is being processed
💬 **Stream responses** - Text appears in real-time
🎨 **Display beautifully** - Clean, modern chat interface
🔄 **Handle conversations** - Message history is maintained

To connect this to your actual VibeKit backend:
1. The API route is ready at \`/api/chat\`
2. It accepts the Vercel AI SDK message format
3. You can integrate your VibeKit Claude Code agent here

Would you like me to help you with any specific coding tasks or questions?`;

        // Stream the response word by word to simulate real streaming
        const words = response.split(' ');
        for (let i = 0; i < words.length; i++) {
          const word = words[i] + (i < words.length - 1 ? ' ' : '');
          await writer.write(encoder.encode(word));
          // Add a small delay to simulate streaming
          await new Promise(resolve => setTimeout(resolve, 50));
        }
        
        await writer.close();
      } catch (error) {
        console.error('Streaming error:', error);
        await writer.close();
      }
    };

    // Start streaming in the background
    simulateResponse();

    // Return the streaming response
    return new Response(stream.readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Handle GET requests for health check
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'vibekit-chat-api',
    sandbox: 'daytona',
    agent: 'claude-code'
  });
} 