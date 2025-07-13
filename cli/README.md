# Claude CLI Client

A UV-powered command-line interface that sends prompts to Claude Code running in the container.

## Features

- 🚀 **UV Executable** - Self-contained script with PEP 723 dependencies
- 📡 **Real-time Streaming** - Stream responses from Claude Code
- 🌐 **HTTP & WebSocket APIs** - Multiple connection options  
- 🔧 **Full Tool Access** - All Claude Code tools available
- 💬 **Interactive Mode** - Chat with Claude Code
- 🔄 **Sync & Async** - Choose your execution style

## Quick Start

### Prerequisites

1. **Install UV** (if not already installed):
   ```bash
   curl -LsSf https://astral.sh/uv/install.sh | sh
   ```

2. **Start the container** (from parent directory):
   ```bash
   cd ..
   docker-compose up -d
   ```

### Usage

The CLI is a UV executable with inline dependencies - no manual installation needed!

```bash
# Make executable (first time only)
chmod +x claude_cli.py

# Basic usage
./claude_cli.py ask "What is Python?"

# Interactive mode
./claude_cli.py ask --interactive

# Check container status
./claude_cli.py status

# Generate code
./claude_cli.py code "Create a REST API with FastAPI"

# List files in container
./claude_cli.py files
```

### Advanced Usage

```bash
# Use specific model
./claude_cli.py ask "Explain Docker" --model claude-sonnet-4-20250514

# Add system prompt
./claude_cli.py ask "Review this code" --system "You are a senior developer"

# Use specific tools
./claude_cli.py ask "Edit the README" --tools "Edit,Read,Write"

# Synchronous execution
./claude_cli.py ask "Generate a report" --sync

# Read prompt from file
./claude_cli.py ask --file prompt.txt

# Connect to remote container
./claude_cli.py ask "Hello" --host remote-host --port 8001
```

### Conversation Continuation

The `--continue` flag allows you to resume the most recent conversation with full context preserved:

```bash
# Start a conversation
./claude_cli.py ask "Create a Python web scraper"

# Continue the conversation later with context preserved
./claude_cli.py ask "Now add error handling" --continue

# Or use the shorthand
./claude_cli.py ask "What about rate limiting?" --continue
```

This feature preserves all previous context, so Claude remembers what you discussed and worked on previously.

### Interactive Mode

```bash
./claude_cli.py ask --interactive

# Available commands in interactive mode:
# - Ask questions naturally
# - 'exit' - Exit interactive mode
# - 'status' - Check container status
# - 'files' - List files in container workspace
```

## Installation Options

### Option 1: Direct UV Execution (Recommended)

No installation needed - just run the script:

```bash
chmod +x claude_cli.py
./claude_cli.py ask "Hello, Claude!"
```

### Option 2: Create System Alias

Add to your shell profile (`~/.bashrc`, `~/.zshrc`, etc.):

```bash
alias claude="$(pwd)/claude_cli.py"
```

Then use:
```bash
claude ask "Hello, Claude!"
```

### Option 3: Install via Script

Use the installation script:

```bash
./install_host_cli.sh
```

## Dependencies

The script uses PEP 723 format for inline dependencies:

- `click>=8.0.0` - Command-line interface
- `requests>=2.25.0` - HTTP client
- `websockets>=10.0.0` - WebSocket client

UV automatically installs these when running the script.

## Configuration

The CLI connects to the container server at `localhost:8001` by default.

You can override with command-line options:
```bash
./claude_cli.py ask "Hello" --host myserver --port 9001
```

## Examples

### Basic Questions
```bash
./claude_cli.py ask "What is Docker?"
./claude_cli.py ask "How do I handle errors in Python?"
```

### Code Generation
```bash
./claude_cli.py code "Create a web scraper"
./claude_cli.py code "Build a CLI calculator"
```

### File Operations
```bash
./claude_cli.py files
./claude_cli.py files --path /workspace/src
./claude_cli.py ask "Analyze all Python files"
```

### Interactive Session
```bash
$ ./claude_cli.py ask --interactive
🚀 Claude CLI Interactive Mode (Container)
Type 'exit' to quit, 'status' for container status, 'files' to list files
============================================================

👤 You: What files are in the workspace?

🤖 Claude Code (in container):
--------------------------------------------------
[Claude analyzes and lists files]
--------------------------------------------------

👤 You: exit
👋 Goodbye!
```

## Troubleshooting

### Cannot connect to container
```bash
# Check if container is running
docker ps

# Check container logs
docker logs claude-code-container

# Restart container
docker-compose restart
```

### UV not found
```bash
# Install UV
curl -LsSf https://astral.sh/uv/install.sh | sh

# Or via package manager
brew install uv  # macOS
pip install uv   # Python
```

### Permission denied
```bash
chmod +x claude_cli.py
```

## Help

```bash
./claude_cli.py --help
./claude_cli.py ask --help
./claude_cli.py status --help
./claude_cli.py files --help
./claude_cli.py code --help
``` 