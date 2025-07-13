# Sandbox Management Scripts

This directory contains scripts for managing containerized environments using different providers: E2B and Fly.io.

## Scripts

### 1. `simple-sandbox.ts` - E2B Sandboxes
Uses the E2B service for fast, ephemeral sandboxes with built-in command execution.

**Features:**
- ✅ Direct command execution via `sandbox.commands.run()`
- ✅ Fast startup (< 2 seconds)
- ✅ Built-in file system access
- ✅ Automatic cleanup and timeouts
- ✅ Streaming command output
- ✅ Template-based approach

**Usage:**
```bash
pnpm exec tsx simple-sandbox.ts
```

**Environment Variables:**
- `E2B_API_KEY` - Your E2B API key
- `E2B_TEMPLATE_ID` - Template ID (from e2b.toml)

### 2. `fly-sandbox.ts` - Fly.io Machines
Uses Fly.io Machines for more persistent, production-ready containers.

**Features:**
- ✅ Persistent machines that can be reused
- ✅ Multiple actions (create, list, stop, delete, exec)
- ✅ Production-ready infrastructure
- ✅ Custom Docker images
- ✅ Multiple regions available
- ✅ Command execution via Fly CLI
- ✅ Streaming command output

**Usage:**
```bash
# Create or reuse a machine
pnpm exec tsx fly-sandbox.ts create

# List all machines
pnpm exec tsx fly-sandbox.ts list

# Stop current machine
pnpm exec tsx fly-sandbox.ts stop

# Delete current machine
pnpm exec tsx fly-sandbox.ts delete

# Execute commands on current machine
pnpm exec tsx fly-sandbox.ts exec "gh auth status"
pnpm exec tsx fly-sandbox.ts exec "pwd && ls -la"

# Show help
pnpm exec tsx fly-sandbox.ts help
```

**Environment Variables:**
- `FLY_API_TOKEN` - Your Fly.io API token (required)
- `FLY_APP_NAME` - Your Fly.io app name (default: claude-prefect-sandbox)
- `DOCKER_IMAGE` - Docker image to use (default: python:3.11-slim)
- `FLY_REGION` - Region to deploy to (default: ord)

## Key Differences

| Feature | E2B | Fly.io |
|---------|-----|--------|
| **Command Execution** | ✅ Built-in via API | ✅ Via Fly CLI |
| **Startup Time** | ~2 seconds | ~30 seconds |
| **Persistence** | Ephemeral (30 min timeout) | Persistent until stopped |
| **Cost Model** | Pay per minute | Pay per hour |
| **Use Case** | Development/testing | Production workloads |
| **Docker Support** | Template-based | Full Docker images |
| **Regions** | Limited | Global |

## Authentication Issues Fix

Both scripts include fixes for the authentication issues encountered:
- Environment variables are properly passed to containers
- GitHub CLI authentication is handled in the startup script
- Directory permissions are managed correctly

## Startup Script Integration

The `startup.sh` script has been updated to:
- Use relative paths (`./workflow`) instead of absolute paths (`/workspace/workflow`)
- Fallback to `/tmp/workflow` if current directory isn't writable
- Handle permission issues gracefully

## Recommendations

- **Use E2B for:** Development, testing, quick experiments, fastest command execution
- **Use Fly.io for:** Production workloads, persistent environments, custom infrastructure, when you need longer-running machines

## Installation

```bash
# Install dependencies
pnpm install

# Set up environment variables (IMPORTANT!)
# See detailed setup guide: README-ENV-SETUP.md
```

## ⚠️ Required Environment Variables

**Before running any scripts**, you need to set up API tokens in your `.env` file:

- **For Fly.io**: `FLY_API_TOKEN` (get from https://fly.io/app/tokens)
- **For E2B**: `E2B_API_KEY` (get from https://e2b.dev)
- **For both**: `ANTHROPIC_API_KEY`, `GITHUB_PAT`, `PREFECT_API_KEY`, etc.

📖 **See [README-ENV-SETUP.md](./README-ENV-SETUP.md) for complete setup instructions** 