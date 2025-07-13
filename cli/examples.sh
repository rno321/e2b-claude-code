#!/bin/bash

# Claude CLI Examples
# This script demonstrates various ways to use the Claude CLI tool

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🎯 Claude CLI Usage Examples${NC}"
echo "=================================="

# Check if API key is set
if [ -z "$ANTHROPIC_API_KEY" ]; then
    echo -e "${YELLOW}⚠️  Please set your ANTHROPIC_API_KEY first:${NC}"
    echo "   export ANTHROPIC_API_KEY='your_key_here'"
    echo "   Or run: ./configure_claude.sh"
    exit 1
fi

# Function to run example with header
run_example() {
    echo -e "\n${GREEN}📋 $1${NC}"
    echo "Command: $2"
    echo "----------------------------------------"
    eval "$2"
    echo "----------------------------------------"
    read -p "Press Enter to continue..."
}

# Basic examples
echo -e "${YELLOW}🔥 Basic Usage Examples${NC}"

run_example "Simple question" \
    "claude ask 'What is Docker and how does it work?'"

run_example "Code generation" \
    "claude code 'Create a Python function to calculate factorial'"

run_example "File analysis" \
    "claude analyze claude_cli.py"

run_example "Different model" \
    "claude ask 'Explain Python decorators' --model claude-3-5-haiku-20241022"

run_example "System prompt" \
    "claude ask 'Review this code for security issues' --system 'You are a security expert'"

# Advanced examples
echo -e "\n${YELLOW}🚀 Advanced Usage Examples${NC}"

# Create a test file for analysis
echo "def hello_world():
    print('Hello, World!')
    return 42

# This is a simple function
result = hello_world()
print(f'Result: {result}')" > test_example.py

run_example "Analyze created file" \
    "claude analyze test_example.py --system 'You are a Python code reviewer'"

run_example "Save output to file" \
    "claude ask 'Explain machine learning basics' --output ml_explanation.txt"

run_example "JSON output format" \
    "claude ask 'List 5 Python best practices' --format json"

# Interactive mode demo
echo -e "\n${YELLOW}💬 Interactive Mode Demo${NC}"
echo "The following command will start interactive mode:"
echo "claude ask --interactive"
echo ""
echo "Commands you can use in interactive mode:"
echo "  • Ask questions naturally"
echo "  • 'clear' - Clear conversation history"
echo "  • 'help' - Show help"
echo "  • 'exit' - Exit interactive mode"
echo ""
read -p "Press Enter to start interactive mode (or Ctrl+C to skip)..."

# Start interactive mode
claude ask --interactive

# Cleanup
rm -f test_example.py ml_explanation.txt

echo -e "\n${GREEN}✅ Examples completed!${NC}"
echo "For more options, run: claude --help" 