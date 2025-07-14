import { NextRequest, NextResponse } from 'next/server';
import { getSession, clearSession } from '../../vibekit-utils';

// GET /api/chat/session/[sessionId] - Get session data
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;
  
  const session = getSession(sessionId);
  if (!session) {
    return NextResponse.json(
      { error: 'Session not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({ session });
}

// DELETE /api/chat/session/[sessionId] - Clear session
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;
  
  clearSession(sessionId);
  
  return NextResponse.json({ 
    message: 'Session cleared successfully',
    sessionId 
  });
} 