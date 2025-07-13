# Docker Deployment with GitHub Actions

This repository automatically builds and deploys Docker images to GitHub Container Registry (GHCR) using GitHub Actions.

## 🚀 Quick Start

1. **Push to main branch** - triggers automatic build:
   ```bash
   git push origin main
   ```

2. **Your image will be available at**:
   ```
   ghcr.io/your-username/your-repo:latest
   ```

3. **Use in your `.env` file**:
   ```env
   DAYTONA_DOCKER_IMAGE=ghcr.io/your-username/your-repo:latest
   ```

## 📦 What Gets Built

The workflow builds from the `Dockerfile` in the root directory, which includes:
- **Python 3.11** with common packages
- **Node.js & npm** for JavaScript tools
- **Claude CLI** (@anthropic-ai/claude-code)
- **GitHub CLI** (gh)
- **Prefect** for workflow management
- **System utilities** (git, curl, jq, etc.)

## 🏷️ Image Tags

### On push to main:
- `ghcr.io/your-username/your-repo:latest`
- `ghcr.io/your-username/your-repo:main`

### On version tags (e.g., `v1.2.3`):
- `ghcr.io/your-username/your-repo:latest`
- `ghcr.io/your-username/your-repo:v1.2.3`
- `ghcr.io/your-username/your-repo:1.2.3`
- `ghcr.io/your-username/your-repo:1.2`
- `ghcr.io/your-username/your-repo:1`

## 🔄 Workflow Triggers

The workflow (`.github/workflows/deploy-ghcr.yml`) runs on:
- **Push to main/master branch** → builds and pushes image
- **Version tags** (`v*`) → builds and pushes with semantic versioning
- **Pull requests** → builds only (no push) for testing

## 🔧 Technical Details

- **Platforms**: Multi-arch builds (linux/amd64, linux/arm64)
- **Caching**: Uses GitHub Actions cache for faster builds
- **Authentication**: Uses `GITHUB_TOKEN` (automatic, no setup needed)
- **Registry**: GitHub Container Registry (ghcr.io)
- **Permissions**: Only needs `contents: read` and `packages: write`

## 📊 Monitoring

Check build status in your repository:
- Go to the **Actions** tab
- Look for **"Deploy to GitHub Container Registry"** workflow
- ✅ Green = Success, ❌ Red = Failed, 🟡 Yellow = In Progress

## 🛠️ Customization

To modify the Docker image:
1. Edit the `Dockerfile`
2. Commit and push to main
3. GitHub Actions will automatically rebuild and push

Example customization:
```dockerfile
# Add to Dockerfile
RUN pip install your-custom-package
RUN npm install -g your-npm-tool
```

## 🔍 Usage Examples

### With Daytona:
```env
DAYTONA_DOCKER_IMAGE=ghcr.io/your-username/your-repo:latest
```

### With Docker CLI:
```bash
docker pull ghcr.io/your-username/your-repo:latest
docker run -it ghcr.io/your-username/your-repo:latest /bin/bash
```

### With docker-compose:
```yaml
services:
  app:
    image: ghcr.io/your-username/your-repo:latest
    environment:
      - ANTHROPIC_API_KEY=your-key
```

## 🎯 Release Process

For versioned releases:
```bash
# Create and push a version tag
git tag v1.0.0
git push origin v1.0.0
```

This creates multiple tagged images for flexible version pinning. 