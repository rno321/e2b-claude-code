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

    // Create AI SDK compatible streaming response
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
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

          // Stream the response character by character in AI SDK format
          for (let i = 0; i < response.length; i++) {
            const char = response[i];
            const chunk = `0:"${char.replace(/"/g, '\\"')}"\n`;
            controller.enqueue(encoder.encode(chunk));
            
            // Add a small delay to simulate streaming
            await new Promise(resolve => setTimeout(resolve, 20));
          }
          
          // Send the final completion chunk
          controller.enqueue(encoder.encode('d:\n'));
          controller.close();
        } catch (error) {
          console.error('Streaming error:', error);
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no', // Disable nginx buffering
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