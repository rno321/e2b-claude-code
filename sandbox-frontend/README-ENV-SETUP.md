# Environment Variables Setup Guide

This guide explains how to set up all the necessary API tokens and environment variables for both E2B and Fly.io sandbox scripts.

## Required API Tokens

### 🔧 **For E2B (simple-sandbox.ts)**
- `E2B_API_KEY` - Your E2B API key
- `E2B_TEMPLATE_ID` - Your E2B template ID

### 🚀 **For Fly.io (fly-sandbox.ts)**
- `FLY_API_TOKEN` - Your Fly.io API token ⚠️ **REQUIRED**
- `FLY_APP_NAME` - Your Fly.io app name (optional, defaults to 'claude-prefect-sandbox')

### 🤖 **For Both (Passed to Containers)**
- `ANTHROPIC_API_KEY` - Claude API key
- `GITHUB_PAT` - GitHub Personal Access Token
- `PREFECT_API_KEY` - Prefect Cloud API key
- `PREFECT_WORKSPACE` - Prefect workspace
- `GIT_REPO` - Repository to clone
- `GIT_USER_NAME` - Git user name
- `GIT_USER_EMAIL` - Git user email

## How to Get API Tokens

### Fly.io API Token
1. Go to https://fly.io/app/tokens
2. Click "Create token"
3. Give it a name and select appropriate permissions
4. Copy the token (starts with `fly_...`)

### E2B API Token
1. Go to https://e2b.dev/docs
2. Sign up/login to get your API key
3. Copy the key (starts with `e2b_...`)

### GitHub Personal Access Token
1. Go to GitHub Settings > Developer settings > Personal access tokens
2. Generate new token with `repo` permissions
3. Copy the token (starts with `ghp_...`)

### Prefect API Key
1. Go to https://cloud.prefect.io
2. Navigate to your workspace settings
3. Create a new API key
4. Copy the key

## Setup Instructions

### 1. Add to your .env file

Add these lines to your `sandbox-frontend/.env` file:

```bash
# === E2B Configuration ===
E2B_API_KEY=your-e2b-api-key-here
E2B_TEMPLATE_ID=your-template-id

# === Fly.io Configuration ===
FLY_API_TOKEN=your-fly-api-token-here
FLY_APP_NAME=claude-prefect-sandbox
DOCKER_IMAGE=python:3.11-slim
FLY_REGION=ord

# === Claude/Anthropic ===
ANTHROPIC_API_KEY=your-anthropic-api-key-here

# === GitHub ===
GITHUB_PAT=your-github-token-here

# === Prefect ===
PREFECT_API_KEY=your-prefect-api-key-here
PREFECT_WORKSPACE=your-account/your-workspace

# === Git Configuration ===
GIT_REPO=your-username/your-repo
GIT_USER_NAME="Your Name"
GIT_USER_EMAIL="your-email@example.com"
```

### 2. Create Fly.io App (First Time Only)

Before using the Fly.io script, you need to create an app:

```bash
# Install Fly CLI first
curl -L https://fly.io/install.sh | sh

# Login to Fly.io
fly auth login

# Create a new app
fly apps create your-app-name

# Set the app name in your .env file
FLY_APP_NAME=your-app-name
```

### 3. Test Your Setup

```bash
# Test E2B sandbox
pnpm exec tsx simple-sandbox.ts

# Test Fly.io sandbox  
pnpm exec tsx fly-sandbox.ts create
pnpm exec tsx fly-sandbox.ts exec "echo 'Hello from Fly.io!'"
```

## Environment Variable Reference

| Variable | Required For | Description |
|----------|-------------|-------------|
| `FLY_API_TOKEN` | Fly.io | **REQUIRED** - API token from fly.io/app/tokens |
| `FLY_APP_NAME` | Fly.io | App name (create with `fly apps create`) |
| `E2B_API_KEY` | E2B | API key from e2b.dev |
| `E2B_TEMPLATE_ID` | E2B | Template ID from your E2B setup |
| `ANTHROPIC_API_KEY` | Both | Claude API key for AI functionality |
| `GITHUB_PAT` | Both | GitHub token for repo access |
| `PREFECT_API_KEY` | Both | Prefect Cloud API key |
| `PREFECT_WORKSPACE` | Both | Prefect workspace (format: account/workspace) |

## Troubleshooting

### "FLY_API_TOKEN environment variable is required"
- Make sure you've added `FLY_API_TOKEN=your-token` to your `.env` file
- Get your token from: https://fly.io/app/tokens
- Restart your terminal after adding the token

### "No app found with name 'claude-prefect-sandbox'"
- Create a Fly.io app first: `fly apps create your-app-name`
- Update `FLY_APP_NAME` in your `.env` file

### "E2B_API_KEY environment variable is required"
- Add `E2B_API_KEY=your-key` to your `.env` file  
- Get your key from: https://e2b.dev

### GitHub Authentication Issues
- Make sure `GITHUB_PAT` has `repo` permissions
- Verify the token is still valid (GitHub tokens can expire)

## Security Notes

⚠️ **Important**: 
- Never commit your `.env` file to git
- The `.env` file is already in `.gitignore`
- Keep your API tokens secure and rotate them regularly
- Use separate tokens for development and production 