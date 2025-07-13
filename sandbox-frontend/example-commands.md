# Example Commands for Fly Sandbox

## Basic System Commands

```bash
# Check the environment
tsx fly-sandbox.ts exec "pwd && whoami && hostname"

# List files and permissions
tsx fly-sandbox.ts exec "ls -la"

# Check disk space
tsx fly-sandbox.ts exec "df -h"

# Check memory and CPU
tsx fly-sandbox.ts exec "free -h && nproc"
```

## Environment Variables (check your secrets)

```bash
# List all environment variables
tsx fly-sandbox.ts exec "printenv"

# Check specific API keys (be careful with this in logs!)
tsx fly-sandbox.ts exec "echo \$ANTHROPIC_API_KEY | head -c 10"
tsx fly-sandbox.ts exec "echo \$GITHUB_PAT | head -c 10"
```

## Python/Development Commands

```bash
# Check Python version and packages
tsx fly-sandbox.ts exec "python --version && pip list"

# Run a Python script
tsx fly-sandbox.ts exec "python -c 'import os; print(\"Session:\", os.environ.get(\"SESSION_ID\"))'"

# Install packages (if your image supports it)
tsx fly-sandbox.ts exec "pip install requests"

# Run a simple web server
tsx fly-sandbox.ts exec "python -m http.server 8000"
```

## Git Operations

```bash
# Check git configuration
tsx fly-sandbox.ts exec "git config --list"

# Clone a repository
tsx fly-sandbox.ts exec "git clone https://github.com/user/repo.git /tmp/repo"

# Check git status in a directory
tsx fly-sandbox.ts exec "cd /workspace && git status"
```

## File Operations

```bash
# Create a file
tsx fly-sandbox.ts exec "echo 'Hello World' > /tmp/hello.txt"

# Read a file
tsx fly-sandbox.ts exec "cat /tmp/hello.txt"

# Create a directory and files
tsx fly-sandbox.ts exec "mkdir -p /workspace/project && echo 'print(\"Hello\")' > /workspace/project/main.py"

# Run the created script
tsx fly-sandbox.ts exec "cd /workspace/project && python main.py"
```

## Session-Specific Commands

```bash
# Create different workspaces for different users
tsx fly-sandbox.ts exec "mkdir -p /workspace/user123" --session user123
tsx fly-sandbox.ts exec "mkdir -p /workspace/user456" --session user456

# Work in user-specific directories
tsx fly-sandbox.ts exec "cd /workspace/user123 && echo 'User 123 workspace' > readme.txt" --session user123
tsx fly-sandbox.ts exec "cd /workspace/user456 && echo 'User 456 workspace' > readme.txt" --session user456

# Check the files
tsx fly-sandbox.ts exec "ls -la /workspace/" --session user123
```

## API Calls (using your secrets)

```bash
# Test GitHub API (if GITHUB_PAT is set)
tsx fly-sandbox.ts exec "curl -H 'Authorization: token \$GITHUB_PAT' https://api.github.com/user"

# Test Anthropic API (if ANTHROPIC_API_KEY is set)
tsx fly-sandbox.ts exec "curl -H 'Authorization: Bearer \$ANTHROPIC_API_KEY' -H 'Content-Type: application/json' -d '{\"model\":\"claude-3-haiku-20240307\",\"max_tokens\":10,\"messages\":[{\"role\":\"user\",\"content\":\"Hi\"}]}' https://api.anthropic.com/v1/messages"
```

## Long-Running Commands

```bash
# Start a background process (Note: will stop when machine stops)
tsx fly-sandbox.ts exec "nohup python -m http.server 8000 > /tmp/server.log 2>&1 &"

# Check if it's running
tsx fly-sandbox.ts exec "ps aux | grep python"

# View logs
tsx fly-sandbox.ts exec "tail -f /tmp/server.log"
```

## Cleanup Commands

```bash
# Remove temporary files
tsx fly-sandbox.ts exec "rm -rf /tmp/*"

# Clear workspace
tsx fly-sandbox.ts exec "rm -rf /workspace/*"
```

## Machine Management

```bash
# Check machine status
tsx fly-sandbox.ts list

# Check sessions
tsx fly-sandbox.ts sessions

# Stop a specific session
tsx fly-sandbox.ts stop --session user123

# Delete a specific session's machine
tsx fly-sandbox.ts delete --session user123
```

## Tips:

1. **Use quotes** around commands with spaces or special characters
2. **Chain commands** with `&&` for sequences
3. **Use `--session`** to isolate different users/contexts
4. **Be careful** with environment variables in logs
5. **Test simple commands first** before complex operations
