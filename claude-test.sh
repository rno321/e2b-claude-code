#!/bin/bash

# Test Claude CLI with a complete command including the prompt
claude -p \
  --append-system-prompt "you're an expert coding agent." \
  --output-format stream-json \
  --verbose \
  --allowedTools "Edit,Write,MultiEdit,Read,Bash" \
  --model claude-sonnet-4-20250514 \
  "Write a Python script that reads a CSV file and prints the first 5 rows"