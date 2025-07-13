# Daytona Sandbox Script

This is a Daytona implementation that mirrors the functionality of the E2B sandbox script (`simple-sandbox.ts`). It provides the same core features using Daytona's cloud infrastructure instead of E2B.

## Prerequisites

1. **Daytona Account**: Sign up at [https://www.daytona.io](https://www.daytona.io)
2. **API Key**: Get your Daytona API key from the dashboard
3. **Node.js**: Ensure you have Node.js and npm/pnpm installed
4. **TypeScript**: Script uses `npx tsx` for execution

## Installation

Install the required dependencies:

```bash
pnpm install @daytonaio/sdk dotenv
# or
npm install @daytonaio/sdk dotenv
```

## Environment Variables

Create a `.env` file in the `sandbox-frontend` directory with the following variables:

### Required
```bash
# Daytona Configuration
DAYTONA_API_KEY=your_daytona_api_key_here
DAYTONA_SERVER_URL=https://app.daytona.io/api  # Optional, defaults to this value
```

### Optional (passed through to sandbox)
```bash
# These will be forwarded to your Daytona sandbox environment
ANTHROPIC_API_KEY=your_anthropic_key
MCP_KEY=your_mcp_key
MCP_PROFILE=your_mcp_profile
GITHUB_PAT=your_github_token
PREFECT_API_KEY=your_prefect_key
PREFECT_WORKSPACE=your_prefect_workspace
GIT_REPO=your_git_repo_url
GIT_USER_NAME=your_git_username
GIT_USER_EMAIL=your_git_email
```

## Usage

Run the script:

```bash
./simple-daytona-sandbox.ts
# or
npx tsx simple-daytona-sandbox.ts
```

## Key Features

- ✅ **Sandbox Creation**: Creates new Daytona sandboxes with custom resources
- ✅ **Sandbox Reuse**: Connects to existing sandboxes to avoid recreation
- ✅ **Environment Variables**: Passes through environment variables to sandbox
- ✅ **Command Execution**: Runs shell commands and scripts in the sandbox
- ✅ **Resource Configuration**: Uses default snapshot resources (custom resources not available with language snapshots)
- ✅ **Auto-timeout**: 30-minute timeout (configurable)
- ✅ **State Management**: Handles stopped and archived sandboxes by restarting them

## Differences from E2B

| Feature | E2B | Daytona |
|---------|-----|---------|
| SDK Package | `@e2b/code-interpreter` | `@daytonaio/sdk` |
| Sandbox Creation | `Sandbox.create()` | `daytona.create()` |
| Connect to Existing | `Sandbox.connect(id)` | `daytona.findOne(id)` |
| Command Execution | `sandbox.commands.run()` | `sandbox.process.codeRun()` |
| Environment Variables | `envs` parameter | `envs` parameter |
| Resource Configuration | Template-based | Direct resource specification |
| Sandbox Listing | `Sandbox.list()` | May need custom implementation |
| Startup Scripts | Direct bash execution | Via `process.codeRun()` |

## Architecture

```mermaid
graph TD
    A[Script Start] --> B{Existing Sandbox ID?}
    B -->|Yes| C[Connect to Existing]
    B -->|No| D[Create New Sandbox]
    C --> E{Sandbox State?}
    E -->|Started| G[Execute Commands]
    E -->|Stopped/Archived| F[Start Sandbox]
    F --> G
    D --> H[Save Sandbox ID]
    H --> I[Run Startup Script]
    I --> G
    G --> J[Display Results]
    J --> K[Keep Running]
```

## Sandbox Management

The script automatically:
- Saves sandbox IDs to `.daytona-sandbox-id.txt`
- Reuses existing sandboxes when possible
- Starts stopped sandboxes automatically
- Keeps sandboxes running for 30 minutes by default

To manually manage sandboxes, you can:
```bash
# List sandboxes (if you have Daytona CLI)
daytona sandbox list

# Stop a sandbox
daytona sandbox stop <sandbox-id>

# Delete a sandbox
daytona sandbox delete <sandbox-id>
```

## Troubleshooting

### Common Issues

1. **API Key Error**
   ```
   ❌ DAYTONA_API_KEY environment variable is required
   ```
   - Solution: Add your Daytona API key to the `.env` file

2. **Sandbox Connection Failed**
   ```
   ❌ Failed to connect to sandbox: <error>
   ```
   - Solution: The sandbox may have been deleted or expired. Delete `.daytona-sandbox-id.txt` to create a new one

3. **Startup Script Failed**
   ```
   ⚠️ Startup script execution failed
   ```
   - This is expected if `/workspace/startup.sh` doesn't exist
   - Create the startup script in your sandbox or modify the script path

4. **Sandbox Not Running Error**
   ```
   ❌ Error: DaytonaError: "Sandbox is not running"
   ```
   - The sandbox is in STOPPED or ARCHIVED state
   - The script automatically starts it, but if this fails, manually delete `.daytona-sandbox-id.txt`

### Environment Variable Debugging

Check if your environment variables are properly loaded:
```typescript
console.log('API Key length:', process.env.DAYTONA_API_KEY?.length || 0);
```

## Advanced Configuration

### Custom Resources
⚠️ **Note**: Custom resources cannot be specified when using language snapshots (like `language: 'python'`). You can either:

1. **Use language snapshots** (recommended for most cases):
```typescript
sandbox = await daytona.create({
  language: 'python',
  autoStopInterval: 3600, // 1 hour
  // Uses default snapshot resources
});
```

2. **Use custom images** for resource control:
```typescript
sandbox = await daytona.create({
  image: Image.debianSlim("3.13"),
  autoStopInterval: 3600, // 1 hour
  resources: {
    cpu: 4,      // 4 CPU cores
    memory: 8,   // 8GB RAM
    disk: 20,    // 20GB disk
  },
});
```

### Custom Images
Use specific Docker images:
```typescript
sandbox = await daytona.create({
  image: Image.debianSlim("3.13"),
  // ... other options
});
```

## Security Notes

- Keep your `DAYTONA_API_KEY` secure and never commit it to version control
- Sandboxes are isolated but consider the data you're processing
- Environment variables are passed to the sandbox - ensure they contain only necessary values
- Sandboxes auto-stop after the configured timeout for cost management

## Support

- [Daytona Documentation](https://www.daytona.io/docs/)
- [Daytona SDK Reference](https://www.daytona.io/docs/typescript-sdk/)
- [Community Support](https://github.com/daytonaio/daytona)

## Migration from E2B

If you're migrating from E2B:
1. Replace `@e2b/code-interpreter` with `@daytonaio/sdk`
2. Update the import statements
3. Replace `E2B_API_KEY` with `DAYTONA_API_KEY`
4. Update sandbox creation and command execution calls
5. Test with a simple command first 