FROM python:3.11-slim

# Set environment variables
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    git \
    nano \
    jq \
    tree \
    htop \
    tar \
    lsof \
    procps \
    nodejs \
    npm \
    && rm -rf /var/lib/apt/lists/*

# Install claude-code using npm (recommended method)
RUN npm install -g @anthropic-ai/claude-code@latest

RUN curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg \
    && chmod go+r /usr/share/keyrings/githubcli-archive-keyring.gpg \
    && echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | tee /etc/apt/sources.list.d/github-cli.list > /dev/null \
    && apt-get update \
    && apt-get install -y gh

# Install Prefect
RUN pip install prefect prefect-cloud uv

# Create working directory
WORKDIR /workspace

COPY .claude/ ./claude/
COPY claude.md ./claude.md

COPY .env.example ./env.example
COPY .mcp.json ./mcp.json

COPY claude-test.sh ./claude-test.sh
COPY startup.sh ./startup.sh

RUN chmod +x claude-test.sh startup.sh
# Expose Prefect port
EXPOSE 4200

# Use proper exec form for better signal handling
CMD ["/workspace/startup.sh"]
