#!/bin/bash

# Script to set Fly.io secrets from .env file
# Usage: ./set-fly-secrets.sh [app-name] [env-file]

set -e  # Exit on any error

# Default values
APP_NAME="${1:-${FLY_APP_NAME}}"
ENV_FILE="${2:-.env}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Fly.io Secrets Manager${NC}"
echo "================================"

# Check if fly CLI is installed
if ! command -v fly &> /dev/null; then
    echo -e "${RED}❌ Fly CLI is not installed${NC}"
    echo "Install it from: https://fly.io/docs/hands-on/install-flyctl/"
    exit 1
fi

# Check if app name is provided
if [ -z "$APP_NAME" ]; then
    echo -e "${RED}❌ App name is required${NC}"
    echo "Usage: $0 <app-name> [env-file]"
    echo "Or set FLY_APP_NAME environment variable"
    exit 1
fi

# Check if .env file exists
if [ ! -f "$ENV_FILE" ]; then
    echo -e "${RED}❌ Environment file '$ENV_FILE' not found${NC}"
    exit 1
fi

echo -e "${BLUE}📱 App: ${YELLOW}$APP_NAME${NC}"
echo -e "${BLUE}📄 Env file: ${YELLOW}$ENV_FILE${NC}"
echo

# Check if user is logged in to Fly
if ! fly auth whoami &> /dev/null; then
    echo -e "${RED}❌ Not logged in to Fly.io${NC}"
    echo "Run: fly auth login"
    exit 1
fi

# Verify app exists
if ! fly apps list | grep -q "^$APP_NAME\s"; then
    echo -e "${RED}❌ App '$APP_NAME' not found${NC}"
    echo "Available apps:"
    fly apps list
    exit 1
fi

echo -e "${GREEN}✅ App '$APP_NAME' found${NC}"
echo

# Count variables to be set
total_vars=0
while IFS= read -r line || [ -n "$line" ]; do
    # Skip empty lines and comments
    if [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]]; then
        continue
    fi
    
    # Check if line contains =
    if [[ "$line" =~ ^[[:space:]]*([^=]+)=(.*)$ ]]; then
        total_vars=$((total_vars + 1))
    fi
done < "$ENV_FILE"

echo -e "${BLUE}📊 Found $total_vars environment variables to set${NC}"

# Ask for confirmation
read -p "❓ Do you want to proceed? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}⏹️  Operation cancelled${NC}"
    exit 0
fi

echo -e "${BLUE}🔧 Setting secrets...${NC}"
echo

# Set secrets
success_count=0
error_count=0
secrets_to_set=""

while IFS= read -r line || [ -n "$line" ]; do
    # Skip empty lines and comments
    if [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]]; then
        continue
    fi
    
    # Parse KEY=VALUE
    if [[ "$line" =~ ^[[:space:]]*([^=]+)=(.*)$ ]]; then
        key="${BASH_REMATCH[1]}"
        value="${BASH_REMATCH[2]}"
        
        # Remove leading/trailing whitespace from key
        key=$(echo "$key" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
        
        # Remove quotes from value if present
        value=$(echo "$value" | sed 's/^["'"'"']//;s/["'"'"']$//')
        
        # Skip empty values
        if [[ -z "$value" ]]; then
            echo -e "${YELLOW}⚠️  Skipping '$key' (empty value)${NC}"
            continue
        fi
        
        # Add to secrets batch (Fly CLI supports setting multiple secrets at once)
        if [[ -n "$secrets_to_set" ]]; then
            secrets_to_set="$secrets_to_set $key=\"$value\""
        else
            secrets_to_set="$key=\"$value\""
        fi
        
        echo -e "${BLUE}📝 Preparing: ${YELLOW}$key${NC}"
    fi
done < "$ENV_FILE"

# Set all secrets in one command for better performance
if [[ -n "$secrets_to_set" ]]; then
    echo -e "\n${BLUE}🚀 Setting all secrets...${NC}"
    
    # Use eval to properly handle the quoted arguments
    if eval "fly secrets set $secrets_to_set --app $APP_NAME"; then
        echo -e "${GREEN}✅ All secrets set successfully!${NC}"
        success_count=$total_vars
    else
        echo -e "${RED}❌ Failed to set secrets${NC}"
        error_count=$total_vars
    fi
else
    echo -e "${YELLOW}⚠️  No valid environment variables found${NC}"
fi

echo
echo -e "${BLUE}📊 Summary:${NC}"
echo -e "   ${GREEN}✅ Success: $success_count${NC}"
echo -e "   ${RED}❌ Errors: $error_count${NC}"

if [[ $success_count -gt 0 ]]; then
    echo
    echo -e "${GREEN}🎉 Secrets have been set for app '$APP_NAME'${NC}"
    echo -e "${BLUE}💡 You can view them with: ${YELLOW}fly secrets list --app $APP_NAME${NC}"
    echo -e "${BLUE}💡 Create a machine with: ${YELLOW}tsx fly-sandbox.ts create${NC}"
fi 