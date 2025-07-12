FROM python:3.11-slim

# Set environment variables
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

# Install claude-code using native binary installer
RUN curl -fsSL claude.ai/install.sh | bash

# Create working directory
WORKDIR /workspace

# Create directories for workflows
RUN mkdir -p /workspace/workflows

# Set the default command
CMD ["/bin/bash"] 