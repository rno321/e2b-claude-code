# Claude Prefect Sandbox

A Docker-based development environment for working with Claude, Prefect, and GitHub integration.

## Features

- **Automated Setup**: Container automatically handles authentication and repository cloning
- **GitHub Integration**: Automatic GitHub CLI authentication
GITHUB_PAT- **Prefect Cloud**: Seamless Prefect Cloud workspace connection
- **Repository Cloning**: Automatic git repository cloning on startup

## Quick Start

1. **Configure Environment Variables**:
   ```bash
   cp .env.example .env
   ```

2. **Update your `.env` file** with your actual credentials:
   ```env
   # Startup script configuration
   GITHUB_PAT=your_github_token_here
   PREFECT_API_KEY=your_prefect_api_key_here
   PREFECT_WORKSPACE=your_account/your_workspace
        GIT_REPO=your-username/your-repo
   GIT_USER_NAME=Your Name
   GIT_USER_EMAIL=you@example.com
   ```

3. **Start the Container**:
   ```bash
   docker-compose up --build
   ```

## Environment Variables

### Required for Startup Script
- `GITHUB_PAT`: GitHub Personal Access Token for authentication
- `PREFECT_API_KEY`: Prefect Cloud API key
- `PREFECT_WORKSPACE`: Prefect workspace in format `account/workspace`
- `GIT_REPO`: Repository to clone (supports owner/repo format or full URL)
- `GIT_USER_NAME`: Your name for Git commits
- `GIT_USER_EMAIL`: Your email for Git commits
- `ANTHROPIC_API_KEY`: Anthropic API key for Claude Code authentication

### Optional
- `MCP_KEY`: MCP configuration key
- `MCP_PROFILE`: MCP profile name

## What Happens on Startup

The `startup.sh` script runs automatically when the Docker container starts (configured in the Dockerfile CMD) and:

1. ✅ **Validates Environment Variables**: Checks all required variables are set
2. 🔐 **GitHub Authentication**: Authenticates with GitHub CLI using your token
3. 👤 **Git Configuration**: Sets up your Git user name and email globally
4. 🤖 **Claude Code Authentication**: Verifies your Anthropic API key is working
5. 🌩️ **Prefect Cloud Login**: Connects to your Prefect Cloud workspace
6. 📦 **Repository Cloning**: Uses optimized cloning (or updates existing repo) to `/workspace/workflow`
7. 📊 **Information Display**: Shows repository and authentication status
8. 🐚 **Interactive Session**: Starts in your cloned repository directory

## Manual Usage

The startup script runs automatically via the Dockerfile CMD. You can also run it manually if needed:

```bash
# Run with default behavior (interactive bash)
./startup.sh

# Run with custom command
./startup.sh python my_script.py

# Override the container's default behavior
docker run -it --env-file .env your-image /bin/bash
```

## Troubleshooting

### Authentication Issues
- Verify your `GITHUB_PAT` has the necessary permissions
- Check your `PREFECT_API_KEY` is valid and not expired
- Ensure `PREFECT_WORKSPACE` format is correct (`account/workspace`)

### Repository Cloning Issues
- Verify the `GIT_REPO` URL is accessible with your GitHub token
- Check if the repository requires specific permissions

### Container Issues
- Ensure Docker and Docker Compose are installed
- Try rebuilding the container: `docker-compose up --build --force-recreate`
- The startup script runs automatically via Dockerfile CMD - no manual intervention needed

### Performance Issues
- **Slow GitHub authentication**: The startup script is optimized to skip re-authentication if already logged in
- **Slow repository cloning**: The script uses optimized cloning with `--depth 1 --single-branch --filter=blob:none` for faster downloads
- **First run**: Initial authentication may take 15-30 seconds, subsequent runs should be faster
- **Subsequent runs**: Repository updates use `git pull` instead of full re-cloning
- **Network issues**: GitHub CLI authentication requires internet connectivity and may be slow on poor networks

## File Structure

```
.
├── Dockerfile              # Container configuration
├── docker-compose.yml      # Docker Compose setup
├── startup.sh             # Main startup script
├── .env.example           # Environment variables template
└── README.md             # This file
```

## Development

The container includes:
- Python 3.11
- GitHub CLI (`gh`)
- Prefect Cloud client
- Node.js and npm
- Claude Code SDK (`@anthropic-ai/claude-code`)

Your cloned repository will be available at `/workspace/workflow` and you'll be automatically placed in that directory when the container starts. 