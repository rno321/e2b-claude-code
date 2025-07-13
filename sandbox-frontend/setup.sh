#!/bin/bash

# Claude E2B Integration Setup Script

echo "🚀 Setting up Claude E2B Integration..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    echo "   Visit: https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | sed 's/v//')
REQUIRED_VERSION="18.0.0"

if ! node -e "process.exit(require('semver').gte('$NODE_VERSION', '$REQUIRED_VERSION') ? 0 : 1)" 2>/dev/null; then
    echo "❌ Node.js version $NODE_VERSION is too old. Please install Node.js 18+ first."
    exit 1
fi

echo "✅ Node.js version: $NODE_VERSION"

# Install dependencies
echo "📦 Installing dependencies..."
if command -v pnpm &> /dev/null; then
    echo "   Using pnpm..."
    pnpm install
elif command -v npm &> /dev/null; then
    echo "   Using npm..."
    npm install
else
    echo "❌ No package manager found. Please install npm or pnpm."
    exit 1
fi

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "⚙️  Creating .env file..."
    cp .env.example .env
    echo "✅ Created .env file from template"
    echo ""
    echo "📝 Please edit .env file and add your API keys:"
    echo "   - E2B_API_KEY (get from https://e2b.dev)"
    echo "   - ANTHROPIC_API_KEY (get from https://console.anthropic.com)"
    echo ""
else
    echo "✅ .env file already exists"
fi

# Check if API keys are set
if [ -f .env ]; then
    source .env
    
    echo "🔑 Checking API keys..."
    
    if [ -z "$E2B_API_KEY" ] || [ "$E2B_API_KEY" = "your_e2b_api_key_here" ]; then
        echo "⚠️  E2B_API_KEY not set in .env file"
        MISSING_KEYS=true
    else
        echo "✅ E2B_API_KEY is set"
    fi
    
    if [ -z "$ANTHROPIC_API_KEY" ] || [ "$ANTHROPIC_API_KEY" = "your_anthropic_api_key_here" ]; then
        echo "⚠️  ANTHROPIC_API_KEY not set in .env file"
        MISSING_KEYS=true
    else
        echo "✅ ANTHROPIC_API_KEY is set"
    fi
    
    if [ "$MISSING_KEYS" = true ]; then
        echo ""
        echo "📝 Please update your .env file with valid API keys before running examples."
        echo ""
    fi
fi

echo "🎉 Setup complete!"
echo ""
echo "📚 Next steps:"
echo "   1. Edit .env file with your API keys (if not done already)"
echo "   2. Run examples:"
echo "      npx tsx claude-e2b.ts                    # Basic CLI example"
echo "      npx tsx examples/basic-usage.ts          # Library usage examples"
echo "      npx tsx examples/basic-usage.ts -i       # Interactive mode"
echo ""
echo "📖 Documentation: See README-e2b.md for detailed usage instructions"
echo ""

# Test TypeScript compilation
echo "🔍 Testing TypeScript compilation..."
if npx tsc --noEmit; then
    echo "✅ TypeScript compilation successful"
else
    echo "❌ TypeScript compilation failed"
    echo "   This may indicate missing types or syntax errors."
fi

echo ""
echo "🏁 Ready to use Claude E2B Integration!" 