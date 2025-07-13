# Claude CLI Client-Server

A powerful client-server architecture for interacting with Claude Code. The CLI client runs on your host machine and sends prompts to Claude Code running inside a Docker container.

## Architecture

```
┌─────────────────┐    HTTP/WebSocket    ┌─────────────────┐
│   Host Machine  │ ◄──────────────────► │   Container     │
│                 │                      │                 │
│ Claude CLI      │                      │ Container       │
│ Client          │                      │ Server          │
│ (claude_cli.py) │                      │ (FastAPI)       │
│                 │                      │                 │
│                 │                      │ Claude Code     │
│                 │                      │ (@anthropic-ai) │
└─────────────────┘                      └─────────────────┘
```

## Features

- 🚀 **Client-Server Architecture** - CLI runs on host, Claude Code in container
- 📡 **Real-time Streaming** - Stream responses from Claude Code
- 🌐 **HTTP & WebSocket APIs** - Multiple connection options
- 🔧 **Full Claude Code Access** - All tools available (Edit, Write, Read, Bash, etc.)
- 📁 **Shared Workspace** - Container workspace mounted to host
- 🐳 **Docker Integration** - Easy container management
- 💬 **Interactive Mode** - Chat with Claude Code
- 🔄 **Synchronous & Asynchronous** - Choose your execution style

## Quick Start

### 1. Start the Container

```bash
# Start the container server
docker-compose up -d

# Check if it's running
docker ps
```

### 2. Install Host CLI

```bash
# Install the CLI client on your host machine
./install_host_cli.sh

# Or install dependencies manually
pip3 install --user click requests websockets
chmod +x claude_cli.py
```

### 3. Set Environment Variables

```bash
# Set your Anthropic API key
export ANTHROPIC_API_KEY="your_api_key_here"

# Or create .env file
echo "ANTHROPIC_API_KEY=your_api_key_here" > .env
```

### 4. Start Using Claude

```bash
# Check container status
claude status

# Ask a question
claude ask "What is Python?"

# Interactive mode
claude ask --interactive

# Generate code
claude code "Create a REST API with FastAPI"

# List files in container
claude files
```

## E2B Template Configuration

This project uses E2B (Code Execution Environment) for running Claude Code in isolated sandboxes. To configure the template with specific resource allocations:

### Build Template with Custom Resources

```bash
# Build template with 4GB RAM and 4 CPUs
e2b template build --memory-mb 4096 --cpu-count 4
```

### Available Configuration Options

- `--memory-mb <memory-mb>`: Memory allocation in megabytes (must be even number)
  - Default: 512MB
  - Recommended for development: 2048MB (2GB)
  - Recommended for production: 4096MB (4GB) or higher

- `--cpu-count <cpu-count>`: Number of CPU cores
  - Default: 2
  - Recommended for development: 2-4
  - Recommended for production: 4-8

### Template Configuration Examples

```bash
# Basic development setup (2GB RAM, 2 CPUs)
e2b template build --memory-mb 2048 --cpu-count 2

# Enhanced development setup (4GB RAM, 4 CPUs)
e2b template build --memory-mb 4096 --cpu-count 4

# Production setup (8GB RAM, 8 CPUs)
e2b template build --memory-mb 8192 --cpu-count 8

# Build with specific template name
e2b template build --name claude-prefect-sandbox --memory-mb 4096 --cpu-count 4
```

### Template Information

The current template configuration can be found in `e2b.toml`:
- **Template Name**: claude-prefect-sandbox
- **Template ID**: fuzhfy2e21lk0wji0mbp
- **Team ID**: e84c56bc-9c21-4416-8b9c-c52c84a0aee0

> **Note**: Memory and CPU settings are applied during template build and become part of the template configuration. You'll need to rebuild the template to change these settings.

## Installation

### Container Setup

1. **Clone and build the container:**
   ```bash
   git clone <repository>
   cd claude-cli
   docker-compose up --build -d
   ```

2. **Verify container is running:**
   ```bash
   docker logs claude-code-container
   curl http://localhost:8001/health
   ```

### Host CLI Setup

1. **Install CLI client:**
   ```bash
   ./install_host_cli.sh
   ```

2. **Manual installation:**
   ```bash
   pip3 install --user click requests websockets
   chmod +x claude_cli.py
   ln -sf $(pwd)/claude_cli.py $HOME/.local/bin/claude
   ```

## Usage

### Basic Commands

```bash
# Check connection to container
claude status

# Simple question
claude ask "Explain Docker containers"

# Use specific model
claude ask "Write a Python function" --model claude-sonnet-4-20250514

# Add system prompt
claude ask "Review this code" --system "You are a senior developer"

# Use specific tools
claude ask "Edit the README" --tools "Edit,Read,Write"

# Synchronous execution (wait for complete response)
claude ask "Generate a report" --sync
```

### Interactive Mode

```bash
# Start interactive session
claude ask --interactive

# Available commands in interactive mode:
# - Ask questions naturally
# - 'exit' - Exit interactive mode
# - 'status' - Check container status
# - 'files' - List files in container workspace
```

### File Operations

```bash
# List files in container workspace
claude files

# List files in specific directory
claude files --path /workspace/src

# Ask Claude to analyze files
claude ask "Analyze all Python files in the current directory"
```

### Container Management

```bash
# Start container
docker-compose up -d

# Stop container
docker-compose down

# View logs
docker logs claude-code-container

# Enter container shell
docker exec -it claude-code-container /bin/bash
```

## Configuration

### Environment Variables

Set these in your `.env` file or environment:

```env
# Required
ANTHROPIC_API_KEY=your_api_key_here

# Optional
PREFECT_API_KEY=your_prefect_key
PREFECT_WORKSPACE=account/workspace
GITHUB_PAT=your_github_token
GIT_USER_NAME=Your Name
GIT_USER_EMAIL=you@example.com
```

### Host CLI Configuration

Edit `~/.config/claude-cli/config.json`:

```json
{
    "container_host": "localhost",
    "container_port": 8001,
    "default_model": "claude-sonnet-4-20250514",
    "default_tools": ["Edit", "Write", "MultiEdit", "Read", "Bash"],
    "default_working_dir": "/workspace",
    "timeout": 300
}
```

## API Endpoints

The container server exposes these endpoints:

- `GET /` - Server info
- `GET /health` - Health check
- `GET /status` - Container status
- `POST /execute` - Execute prompt (streaming)
- `POST /execute-sync` - Execute prompt (synchronous)
- `WS /ws` - WebSocket connection
- `GET /files` - List files

### Example API Usage

```bash
# Check health
curl http://localhost:8001/health

# Execute prompt
curl -X POST http://localhost:8001/execute-sync \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Hello, Claude!", "model": "claude-sonnet-4-20250514"}'

# List files
curl http://localhost:8001/files?path=/workspace
```

## Examples

### Basic Usage

```bash
# Ask about a technology
claude ask "What is Kubernetes and how does it work?"

# Get help with code
claude ask "How do I handle exceptions in Python?"

# Generate documentation
claude ask "Create documentation for the API endpoints"
```

### Code Generation

```bash
# Generate a web scraper
claude code "Create a web scraper for news articles"

# Build a CLI tool
claude code "Build a command-line calculator in Python"

# Create a database schema
claude code "Design a PostgreSQL schema for a blog application"
```

### File Analysis

```bash
# Analyze Python files
claude ask "Review all Python files for code quality issues"

# Check for security vulnerabilities
claude ask "Scan the codebase for security vulnerabilities" --system "You are a security expert"

# Generate tests
claude ask "Create unit tests for the main functions"
```

### Interactive Session

```bash
$ claude ask --interactive
🚀 Claude CLI Interactive Mode (Container)
Type 'exit' to quit, 'status' for container status, 'files' to list files
============================================================

👤 You: What files are in the workspace?

🤖 Claude Code (in container):
--------------------------------------------------
I'll check what files are in the workspace for you.

[Lists files and explains their purpose]
--------------------------------------------------

👤 You: Analyze the main Python file

🤖 Claude Code (in container):
--------------------------------------------------
I'll analyze the main Python file in detail...

[Provides detailed analysis with suggestions]
--------------------------------------------------

👤 You: exit
👋 Goodbye!
```

## Troubleshooting

### Common Issues

**Cannot connect to container:**
```bash
# Check if container is running
docker ps

# Check logs
docker logs claude-code-container

# Restart container
docker-compose restart
```

**CLI command not found:**
```bash
# Check if it's in PATH
which claude

# Use full path
./claude_cli.py ask "Hello"

# Add to PATH
export PATH="$HOME/.local/bin:$PATH"
```

**API key not set:**
```bash
# Set environment variable
export ANTHROPIC_API_KEY="your_key_here"

# Or add to .env file
echo "ANTHROPIC_API_KEY=your_key_here" > .env
```

### Getting Help

```bash
# CLI help
claude --help
claude ask --help

# Container logs
docker logs claude-code-container

# Server status
claude status

# Container shell
docker exec -it claude-code-container /bin/bash
```

## Development

### Project Structure

```
├── claude_cli.py              # Host CLI client
├── container_server.py        # Container FastAPI server
├── Dockerfile                 # Container build instructions
├── docker-compose.yml         # Container orchestration
├── requirements.txt           # Python dependencies
├── install_host_cli.sh        # Host CLI installation
├── examples.sh               # Usage examples
└── README.md                 # This file
```

### Building and Testing

```bash
# Build container
docker-compose build

# Run tests
docker-compose run claude-container python -m pytest

# Debug mode
docker-compose up --build

# Check server directly
curl http://localhost:8001/status
```

## License

MIT License - see LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

**Happy coding with Claude! 🚀** 