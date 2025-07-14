# Claude Code Assistant Chat Interface

A beautiful, modern chat interface built with Next.js and the Vercel AI SDK that connects to your VibeKit Claude Code backend.

## Features

✨ **Beautiful Design**
- Modern, clean chat interface with dark mode support
- Smooth animations and transitions
- Responsive design that works on all devices
- Custom scrollbars and elegant typography

🤖 **AI-Powered Conversations**
- Real-time streaming responses
- Message history preservation
- Loading states and error handling
- Professional chat bubbles with user/assistant distinction

🔧 **Technical Implementation**
- Built with Next.js 15 and React 19
- Vercel AI SDK for seamless chat integration
- Tailwind CSS for responsive styling
- Lucide React for beautiful icons
- TypeScript for type safety

## Components

### Main Chat Interface (`app/page.tsx`)
- Full-screen chat layout
- Message rendering with proper formatting
- Input handling with send button
- Loading states and empty state

### API Route (`app/api/chat/route.ts`)
- Compatible with Vercel AI SDK message format
- Streaming text responses
- Error handling and validation
- Ready for VibeKit integration

## Usage

1. **Start the development server:**
   ```bash
   pnpm dev
   ```

2. **Open your browser to:**
   ```
   http://localhost:3000
   ```

3. **Start chatting:**
   - Type your message in the input field
   - Click send or press Enter
   - Watch the AI respond in real-time

## Integration with VibeKit

The current implementation includes a demo response. To connect to your actual VibeKit backend:

1. **Update the API route** (`app/api/chat/route.ts`):
   - Import your VibeKit utilities
   - Replace the simulation with actual VibeKit calls
   - Handle the streaming response from Claude Code

2. **Example integration:**
   ```typescript
   // In app/api/chat/route.ts
   import { createVibeKitConfig, formatPromptWithContext } from './vibekit-utils';
   
   const { VibeKit } = await import('@vibe-kit/sdk');
   const config = createVibeKitConfig();
   const vibeKit = new VibeKit(config);
   
   // Use vibeKit.generateCode() and stream the response
   ```

## Customization

### Styling
- Modify colors in `app/page.tsx` by updating Tailwind classes
- Add custom CSS in `app/globals.css`
- Update the theme by modifying the gradient backgrounds

### Functionality
- Add message persistence by storing in localStorage or database
- Implement user authentication
- Add file upload capabilities
- Include code syntax highlighting

## Dependencies

```json
{
  "ai": "^4.3.18",
  "@ai-sdk/react": "^1.2.12",
  "lucide-react": "^0.525.0",
  "tailwindcss": "^4.1.11",
  "@tailwindcss/typography": "^0.5.16"
}
```

## Browser Support

- Chrome/Edge 88+
- Firefox 87+
- Safari 14+
- Mobile browsers with modern JavaScript support

## Performance

- Optimized for streaming responses
- Minimal bundle size with tree shaking
- Efficient re-rendering with React hooks
- Responsive design that works on all screen sizes

---

**Ready to chat with Claude Code!** 🚀 