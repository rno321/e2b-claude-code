#!/bin/bash

# Host CLI Installation Script
# This script installs the Claude CLI client on the host machine

set -e

echo "🚀 Installing Claude CLI Client on Host Machine..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Python is available
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}❌ Python 3 is not installed${NC}"
    echo -e "${YELLOW}   Please install Python 3.8 or higher${NC}"
    exit 1
fi

# Check if pip is available
if ! command -v pip3 &> /dev/null; then
    echo -e "${RED}❌ pip3 is not installed${NC}"
    echo -e "${YELLOW}   Please install pip3${NC}"
    exit 1
fi

# Install client dependencies
echo -e "${YELLOW}📦 Installing client dependencies...${NC}"
pip3 install --user \
    click>=8.0.0 \
    requests>=2.25.0 \
    websockets>=10.0.0

# Make claude_cli.py executable
chmod +x claude_cli.py

# Create a symlink or copy to system bin
echo -e "${YELLOW}🔗 Setting up claude command...${NC}"

# Try to create symlink in user's local bin
if [ -d "$HOME/.local/bin" ]; then
    ln -sf "$(pwd)/claude_cli.py" "$HOME/.local/bin/claude"
    echo -e "${GREEN}✅ Created symlink in $HOME/.local/bin/claude${NC}"
    
    # Add to PATH if not already there
    if [[ ":$PATH:" != *":$HOME/.local/bin:"* ]]; then
        echo -e "${YELLOW}⚠️  $HOME/.local/bin is not in your PATH${NC}"
        echo -e "${YELLOW}   Add this to your shell profile:${NC}"
        echo -e "${YELLOW}   export PATH=\"\$HOME/.local/bin:\$PATH\"${NC}"
    fi
    
elif [ -w /usr/local/bin ]; then
    # Try system-wide installation
    ln -sf "$(pwd)/claude_cli.py" /usr/local/bin/claude
    echo -e "${GREEN}✅ Created symlink in /usr/local/bin/claude${NC}"
    
else
    # Fallback: just make it executable
    echo -e "${YELLOW}⚠️  Cannot create system symlink${NC}"
    echo -e "${YELLOW}   Run directly with: ./claude_cli.py${NC}"
    echo -e "${YELLOW}   Or add $(pwd) to your PATH${NC}"
fi

# Create config directory
mkdir -p "$HOME/.config/claude-cli"

# Create default config
cat > "$HOME/.config/claude-cli/config.json" << EOF
{
    "container_host": "localhost",
    "container_port": 8001,
    "default_model": "claude-sonnet-4-20250514",
    "default_tools": ["Edit", "Write", "MultiEdit", "Read", "Bash"],
    "default_working_dir": "/workspace",
    "timeout": 300
}
EOF

echo -e "${GREEN}✅ Created default configuration${NC}"

# Test installation
echo -e "${YELLOW}🔍 Testing installation...${NC}"

# Check if command is available
if command -v claude &> /dev/null; then
    echo -e "${GREEN}✅ Claude CLI client installed successfully!${NC}"
    
    # Test connection (this will fail if container isn't running, but that's ok)
    echo -e "${YELLOW}🔗 Testing connection to container...${NC}"
    if python3 claude_cli.py status 2>/dev/null; then
        echo -e "${GREEN}✅ Container is running and accessible${NC}"
    else
        echo -e "${YELLOW}⚠️  Container is not running${NC}"
        echo -e "${YELLOW}   Start it with: docker-compose up -d${NC}"
    fi
    
    echo -e "${GREEN}🎉 Installation complete!${NC}"
    echo -e "${GREEN}📋 Quick start:${NC}"
    echo -e "${GREEN}  1. Start container: docker-compose up -d${NC}"
    echo -e "${GREEN}  2. Check status: claude status${NC}"
    echo -e "${GREEN}  3. Ask Claude: claude ask 'Hello, Claude!'${NC}"
    echo -e "${GREEN}  4. Interactive mode: claude ask --interactive${NC}"
    
elif [ -f "$HOME/.local/bin/claude" ]; then
    echo -e "${YELLOW}⚠️  Claude CLI installed but not in PATH${NC}"
    echo -e "${YELLOW}   Add $HOME/.local/bin to your PATH or run:${NC}"
    echo -e "${YELLOW}   $HOME/.local/bin/claude ask 'Hello, Claude!'${NC}"
    
else
    echo -e "${YELLOW}⚠️  Claude CLI installed but no system command created${NC}"
    echo -e "${YELLOW}   Run directly with: ./claude_cli.py${NC}"
fi

echo -e "${GREEN}📖 For help, run: claude --help${NC}" 