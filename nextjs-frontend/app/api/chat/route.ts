import { NextRequest, NextResponse } from 'next/server';
import { ChatRequest, ChatStreamEvent } from './types';
import { 
  createVibeKitConfig, 
  formatPromptWithContext, 
  validateEnvironment,
  generateSessionId,
  saveSession 
} from './vibekit-utils';

export async function POST(request: NextRequest) {
  // Validate environment configuration
  const envValidation = validateEnvironment();
  if (!envValidation.valid) {
    return NextResponse.json(
      { error: 'Invalid configuration', details: envValidation.errors },
      { status: 500 }
    );
  }

  try {
    const body: ChatRequest = await request.json();
    const { prompt, mode = 'code', sessionId = generateSessionId(), context } = body;

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }

    // Format prompt with context if provided
    const formattedPrompt = formatPromptWithContext(prompt, context);

    // Initialize VibeKit with configuration
    const { VibeKit } = await import('@vibe-kit/sdk');
    const config = createVibeKitConfig();
    const vibeKit = new VibeKit(config);

    // Set up streaming response
    const stream = new TransformStream();
    const writer = stream.writable.getWriter();
    const encoder = new TextEncoder();

    // Start the code generation process
    const generatePromise = vibeKit.generateCode({
      prompt: formattedPrompt,
      mode,
      sessionId,
      callbacks: {
        onUpdate: async (data) => {
          // Stream updates to the client
          const update: ChatStreamEvent = {
            type: 'update',
            data
          };
          await writer.write(encoder.encode(JSON.stringify(update) + '\n'));
        },
        onError: async (error) => {
          // Stream error to the client
          const errorMessage: ChatStreamEvent = {
            type: 'error',
            error: error.message
          };
          await writer.write(encoder.encode(JSON.stringify(errorMessage) + '\n'));
          await writer.close();
        },
        onComplete: async (result) => {
          // Save session data
          saveSession(sessionId, {
            result,
            context,
            timestamp: new Date().toISOString()
          });

          // Stream completion to the client
          const completion: ChatStreamEvent = {
            type: 'complete',
            result: {
              sessionId,
              response: result.response || '',
              files: result.files,
              commands: result.commands,
              metadata: result.metadata
            }
          };
          await writer.write(encoder.encode(JSON.stringify(completion) + '\n'));
          await writer.close();
        }
      }
    });

    // Handle the generation in the background
    generatePromise.catch(async (error) => {
      const errorMessage = JSON.stringify({
        type: 'error',
        error: error.message || 'Unknown error occurred'
      }) + '\n';
      await writer.write(encoder.encode(errorMessage));
      await writer.close();
    });

    // Return the streaming response
    return new Response(stream.readable, {
      headers: {
        'Content-Type': 'text/event-stream',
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