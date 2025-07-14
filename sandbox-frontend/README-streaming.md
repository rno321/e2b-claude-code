# Daytona Streaming Logging

This implementation adds real-time log streaming capabilities to Daytona sandbox operations, based on the official [Daytona Log Streaming documentation](https://www.daytona.io/docs/log-streaming/).

## Features

- **Asynchronous streaming**: For long-running background tasks
- **Synchronous streaming**: For commands with predictable duration
- **File logging**: Optional saving of logs to timestamped files
- **Session management**: Proper session handling for command execution
- **Parallel streaming**: Support for multiple concurrent streams

## Files

- `simple-daytona-sandbox.ts` - Main sandbox management script with streaming capabilities
- `logs/` - Directory where log files are saved (auto-created)

## Usage

### Basic Usage

```bash
# Run with basic functionality
npx tsx simple-daytona-sandbox.ts
```

### Environment Variables

```bash
# Required
DAYTONA_API_KEY=your-api-key

# Optional
DAYTONA_SNAPSHOT_NAME=your-snapshot-name
DAYTONA_AUTO_STOP=60
```

### Programmatic Usage

```typescript
import { Daytona } from '@daytonaio/sdk';

// Initialize Daytona client
const daytona = new Daytona({ apiKey: process.env.DAYTONA_API_KEY });
const sandbox = await daytona.create({ snapshot: 'your-snapshot' });

// Simple streaming
await streamCommand(sandbox, 'your-command', {
  async: true,
  logToFile: true,
  logFileName: 'my-command.log'
});

// Manual streaming with full control
await sandbox.process.createSession('my-session');
const cmdResult = await sandbox.process.executeSessionCommand('my-session', {
  command: 'long-running-command',
  async: true,
});

await sandbox.process.getSessionCommandLogs('my-session', cmdResult.cmdId, (chunk) => {
  console.log('Log chunk:', chunk);
});
```

## Streaming Types

### Asynchronous Streaming
- Use for long-running processes
- Allows other operations to continue while streaming
- Best for background tasks, builds, deployments

### Synchronous Streaming
- Use for commands with predictable duration
- Blocks until command completes
- Best for interactive commands, quick operations

## Log Files

- Logs are saved in the `logs/` directory
- Files are timestamped: `command-1234567890.log`
- Custom filenames can be specified
- Files include raw command output with timestamps

## Error Handling

The implementation includes proper error handling for:
- Session creation failures
- Command execution errors
- Log streaming interruptions
- File system operations

## Best Practices

1. **Session Management**: Use unique session IDs for each command
2. **Error Handling**: Always wrap streaming operations in try-catch blocks
3. **Resource Cleanup**: Sessions are automatically cleaned up on completion
4. **Log Rotation**: Consider implementing log rotation for long-running applications
5. **Performance**: Use async streaming for CPU-intensive operations

## Examples

### Basic Command Streaming
```typescript
await streamCommand(sandbox, 'echo "Hello World"', {
  sessionId: 'hello-session',
  async: false
});
```

### Long-running Process with File Logging
```typescript
await streamCommand(sandbox, 'npm install', {
  sessionId: 'npm-install',
  async: true,
  logToFile: true,
  logFileName: 'npm-install.log'
});
```

### Multiple Parallel Streams
```typescript
const commands = [
  { cmd: 'build-frontend', session: 'frontend' },
  { cmd: 'build-backend', session: 'backend' },
  { cmd: 'run-tests', session: 'tests' }
];

await Promise.all(commands.map(({ cmd, session }) => 
  streamCommand(sandbox, cmd, { sessionId: session, async: true })
));
```

## Troubleshooting

- **Session conflicts**: Use unique session IDs for each command
- **Log file permissions**: Ensure write permissions for the `logs/` directory
- **Command hanging**: Check if commands require user input (not supported in streaming)
- **Memory issues**: For very long-running commands, consider log rotation

## API Reference

See the [Daytona Log Streaming documentation](https://www.daytona.io/docs/log-streaming/) for complete API details. 