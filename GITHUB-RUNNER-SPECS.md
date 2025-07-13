# GitHub Runner Specifications Guide

This guide explains how to configure GitHub Actions runner specifications for optimal Docker build performance.

## 🖥️ **Available Runner Types**

### Standard GitHub-Hosted Runners (Free)

| Runner | vCPUs | RAM | Storage | OS |
|--------|-------|-----|---------|-------|
| `ubuntu-latest` | 2 | 7 GB | 14 GB SSD | Ubuntu 22.04 |
| `ubuntu-22.04` | 2 | 7 GB | 14 GB SSD | Ubuntu 22.04 |
| `ubuntu-20.04` | 2 | 7 GB | 14 GB SSD | Ubuntu 20.04 |
| `windows-latest` | 2 | 7 GB | 14 GB SSD | Windows Server 2022 |
| `macos-latest` | 3 | 14 GB | 14 GB SSD | macOS 12 |

### Larger GitHub-Hosted Runners (Paid)

| Runner | vCPUs | RAM | Storage | Cost/min* |
|--------|-------|-----|---------|-----------|
| `ubuntu-latest-4-cores` | 4 | 16 GB | 14 GB SSD | $0.008 |
| `ubuntu-latest-8-cores` | 8 | 32 GB | 14 GB SSD | $0.016 |
| `ubuntu-latest-16-cores` | 16 | 64 GB | 14 GB SSD | $0.032 |

*Approximate costs - check GitHub pricing for current rates

## 🏗️ **Docker Build Performance Comparison**

### Build Time Estimates (Multi-platform Docker builds)

- **ubuntu-latest** (2 vCPUs): ~8-15 minutes
- **ubuntu-latest-4-cores** (4 vCPUs): ~4-8 minutes  
- **ubuntu-latest-8-cores** (8 vCPUs): ~3-6 minutes
- **ubuntu-latest-16-cores** (16 vCPUs): ~2-4 minutes

## 🔧 **How to Change Runner Specs**

### Option 1: Edit the workflow file directly

```yaml
jobs:
  build-and-push:
    runs-on: ubuntu-latest-4-cores  # Change this line
```

### Option 2: Use environment variables (for flexibility)

```yaml
env:
  RUNNER_TYPE: ubuntu-latest-4-cores

jobs:
  build-and-push:
    runs-on: ${{ env.RUNNER_TYPE }}
```

### Option 3: Matrix strategy (test multiple runners)

```yaml
strategy:
  matrix:
    runner: [ubuntu-latest, ubuntu-latest-4-cores]

jobs:
  build-and-push:
    runs-on: ${{ matrix.runner }}
```

## 💰 **Cost Considerations**

### For Public Repositories:
- **Standard runners**: Free (2,000 minutes/month)
- **Larger runners**: Paid only

### For Private Repositories:
- **Standard runners**: Free tier includes 2,000 minutes/month
- **Larger runners**: Paid only
- **Overages**: $0.008/minute for Linux

### Cost Optimization Tips:

1. **Use caching** (already enabled in the workflow):
   ```yaml
   cache-from: type=gha
   cache-to: type=gha,mode=max
   ```

2. **Skip builds on documentation changes**:
   ```yaml
   on:
     push:
       paths-ignore:
         - '**.md'
         - 'docs/**'
   ```

3. **Use conditional builds**:
   ```yaml
   if: github.event_name == 'push' && github.ref == 'refs/heads/main'
   ```

## 🎯 **Recommended Runner Selection**

### For Small Projects:
```yaml
runs-on: ubuntu-latest  # Free, sufficient for basic builds
```

### For Medium Projects with Regular Builds:
```yaml
runs-on: ubuntu-latest-4-cores  # Good balance of speed and cost
```

### For Large Projects or Time-Critical Builds:
```yaml
runs-on: ubuntu-latest-8-cores  # Faster builds, higher cost
```

### For Enterprise/High-Volume:
```yaml
runs-on: ubuntu-latest-16-cores  # Maximum performance
```

## 🔄 **Self-Hosted Runners (Advanced)**

For ultimate control over specs:

1. **Set up your own runner**:
   ```bash
   # On your server
   ./config.sh --url https://github.com/your-org/your-repo --token YOUR_TOKEN
   ```

2. **Use in workflow**:
   ```yaml
   runs-on: self-hosted
   # or with labels
   runs-on: [self-hosted, linux, x64, gpu]
   ```

### Benefits:
- ✅ Custom hardware specs
- ✅ Persistent storage
- ✅ Pre-installed tools
- ✅ Better security for private repos

### Considerations:
- ❌ Setup and maintenance overhead
- ❌ Security responsibilities
- ❌ Need to manage updates

## 📊 **Monitoring Runner Performance**

Add timing to your workflow:

```yaml
- name: Build and push Docker image
  id: build
  uses: docker/build-push-action@v5
  with:
    # ... your config

- name: Build summary
  run: |
    echo "Build completed in: ${{ steps.build.outputs.duration }}"
    echo "Image digest: ${{ steps.build.outputs.digest }}"
```

## 🚀 **Quick Configuration Changes**

### For your current workflow:

1. **Keep free runner** (slower but free):
   ```yaml
   runs-on: ubuntu-latest
   ```

2. **Upgrade to faster runner** (recommended):
   ```yaml
   runs-on: ubuntu-latest-4-cores
   ```

3. **Maximum performance** (for time-sensitive builds):
   ```yaml
   runs-on: ubuntu-latest-8-cores
   ```

The choice depends on your build frequency, time requirements, and budget constraints. 