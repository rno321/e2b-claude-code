#!/bin/bash

# Startup script for Docker container
# This script runs when the container starts to set up authentication and clone repositories

set -e  # Exit on any error

echo "🚀 Starting container setup..."

# Function to check if required environment variables are set
check_env_var() {
    local var_name=$1
    local var_value=${!var_name}
    
    if [ -z "$var_value" ]; then
        echo "❌ Error: Environment variable $var_name is not set"
        exit 1
    fi
}

# Check required environment variables
echo "📋 Checking required environment variables..."
check_env_var "GITHUB_PAT"
check_env_var "PREFECT_API_KEY"
check_env_var "PREFECT_WORKSPACE"
check_env_var "GIT_REPO"
check_env_var "GIT_USER_NAME"
check_env_var "GIT_USER_EMAIL"
check_env_var "ANTHROPIC_API_KEY"

# GitHub CLI authentication
echo "🔐 Checking GitHub authentication..."

# Check if already authenticated
if gh auth status > /dev/null 2>&1; then
    echo "✅ GitHub already authenticated"
else
    echo "🔐 Authenticating with GitHub..."
    # Use --skip-ssh-key to speed up authentication and --hostname to be explicit
    if ! timeout 30 bash -c "echo '$GITHUB_PAT' | gh auth login --with-token --skip-ssh-key --hostname github.com"; then
        echo "❌ Failed to authenticate with GitHub (timeout after 30s)"
        exit 1
    fi
    
    # Quick verification
    if gh auth status > /dev/null 2>&1; then
        echo "✅ GitHub authentication successful"
    else
        echo "❌ GitHub authentication verification failed"
        exit 1
    fi
fi

# Configure Git user identity
echo "👤 Configuring Git user identity..."
if ! git config --global user.name "$GIT_USER_NAME"; then
    echo "❌ Failed to set Git user name"
    exit 1
fi

if ! git config --global user.email "$GIT_USER_EMAIL"; then
    echo "❌ Failed to set Git user email"
    exit 1
fi

echo "✅ Git configuration successful"
echo "  - Name: $GIT_USER_NAME"
echo "  - Email: $GIT_USER_EMAIL"

# # Claude Code authentication verification
# echo "🤖 Verifying Claude Code authentication..."
# if claude /status > /dev/null 2>&1; then
#     echo "✅ Claude Code authentication successful"
# else
#     echo "❌ Claude Code authentication failed"
#     echo "💡 Make sure ANTHROPIC_API_KEY is set with a valid API key"
#     echo "   You can get an API key from: https://console.anthropic.com/"
# fi

# Prefect Cloud authentication
echo "🌩️  Authenticating with Prefect Cloud..."
if ! prefect cloud login --key "$PREFECT_API_KEY" --workspace "$PREFECT_WORKSPACE"; then
    echo "❌ Failed to authenticate with Prefect Cloud"
    exit 1
fi

# Verify Prefect authentication
if prefect cloud workspace ls > /dev/null 2>&1; then
    echo "✅ Prefect Cloud authentication successful"
else
    echo "❌ Prefect Cloud authentication verification failed"
    exit 1
fi

# Clone the repository
echo "📦 Checking repository..."
REPO_DIR="/workspace/workflow"

# Check if repository already exists and is up to date
if [ -d "$REPO_DIR/.git" ]; then
    echo "📁 Repository directory exists, checking if up to date..."
    cd "$REPO_DIR"
    
    # Check if it's the same repository
    CURRENT_REMOTE=$(git remote get-url origin 2>/dev/null || echo "")
    EXPECTED_REMOTE="https://github.com/${GIT_REPO}.git"
    
    if [[ "$CURRENT_REMOTE" == *"$GIT_REPO"* ]]; then
        echo "📡 Updating existing repository..."
        if git pull --ff-only > /dev/null 2>&1; then
            echo "✅ Repository updated successfully"
        else
            echo "⚠️  Pull failed, re-cloning..."
            cd /workspace
            rm -rf "$REPO_DIR"
            NEED_CLONE=true
        fi
    else
        echo "🔄 Different repository, re-cloning..."
        cd /workspace
        rm -rf "$REPO_DIR"
        NEED_CLONE=true
    fi
else
    NEED_CLONE=true
fi

if [ "$NEED_CLONE" = true ]; then
    echo "📦 Cloning repository (optimized)..."
    
    # Use shallow clone for faster cloning - only recent commits and single branch
    if ! gh repo clone "$GIT_REPO" "$REPO_DIR" -- --depth 1 --single-branch --filter=blob:none; then
        echo "⚠️  Optimized clone failed, trying standard clone..."
        # Fallback to standard clone if optimized version fails
        if ! gh repo clone "$GIT_REPO" "$REPO_DIR"; then
            echo "❌ Failed to clone repository: $GIT_REPO"
            exit 1
        fi
    fi
    
    echo "✅ Repository cloned successfully to $REPO_DIR"
fi

# Change to the repository directory
cd "$REPO_DIR"

# Display repository information
echo "📊 Repository Information:"
echo "  - Repository: $GIT_REPO"
echo "  - Branch: $(git branch --show-current)"
echo "  - Last commit: $(git log -1 --oneline)"
echo "  - Files: $(find . -type f -name "*.py" | wc -l) Python files found"

echo "🎉 Container setup completed successfully!"
echo "📂 You are now in the repository directory: $REPO_DIR"

# Execute any additional command passed to the script
if [ $# -gt 0 ]; then
    echo "🔧 Executing additional command: $@"
    exec "$@"
else
    # Check if we have a TTY (interactive terminal)
    if [ -t 0 ]; then
        # Interactive mode - start bash session
        echo "🐚 Starting interactive bash session..."
        exec /bin/bash
    else
        # Non-interactive mode (like Fly machines) - keep container alive
        echo "🐚 Starting container in daemon mode..."
        echo "💡 Container will stay alive and ready for commands"
        exec tail -f /dev/null
    fi
fi 