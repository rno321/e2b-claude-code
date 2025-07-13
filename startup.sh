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
check_env_var "ANTHROPIC_AUTH_TOKEN"

# GitHub CLI authentication
echo "🔐 Authenticating with GitHub..."
if ! echo "$GITHUB_PAT" | gh auth login --with-token; then
    echo "❌ Failed to authenticate with GitHub"
    exit 1
fi

# Verify GitHub authentication
if gh auth status; then
    echo "✅ GitHub authentication successful"
else
    echo "❌ GitHub authentication verification failed"
    exit 1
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

# Claude Code authentication verification
echo "🤖 Verifying Claude Code authentication..."
if claude /status > /dev/null 2>&1; then
    echo "✅ Claude Code authentication successful"
else
    echo "❌ Claude Code authentication failed"
    echo "💡 Make sure ANTHROPIC_AUTH_TOKEN is set with a valid API key"
    echo "   You can get an API key from: https://console.anthropic.com/"
fi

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
echo "📦 Cloning repository..."
REPO_DIR="/workspace/workflow"

# Remove existing directory if it exists
if [ -d "$REPO_DIR" ]; then
    echo "🗑️  Removing existing repository directory..."
    rm -rf "$REPO_DIR"
fi

# Clone the repository using GitHub CLI
if ! gh repo clone "$GIT_REPO" "$REPO_DIR"; then
    echo "❌ Failed to clone repository: $GIT_REPO"
    exit 1
fi

echo "✅ Repository cloned successfully to $REPO_DIR"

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
    # Start an interactive bash session
    echo "🐚 Starting interactive bash session..."
    exec /bin/bash
fi 