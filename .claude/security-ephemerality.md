
# 🔒 Security & Ephemerality Constraints

This sub-rule provides strict guidelines for operating securely within the short-lived E2B sandbox environment.

## 1. Secrets Handling

-   **Zero Trust for Sandbox**: Treat the sandbox environment as untrusted and temporary. No secrets should ever be saved to the local filesystem.
-   **Credential Injection**: The only approved methods for handling secrets are:
    1.  Reading them from Prefect Blocks (`Secret.load(...)` or `AwsCredentials.load(...)`).
    2.  Receiving them as parameters in a flow run triggered by an external system like Pipedream.
-   **No Interactive Login**: The agent must not generate code that requires interactive `input()` for passwords or tokens.

## 2. Resource Management

-   **Filesystem Cleanup**: The agent is not responsible for filesystem cleanup, as the E2B sandbox environment is automatically destroyed. However, it should not be designed to write unnecessary or large files to disk.
-   **External Resource Cleanup**: If a workflow creates resources in an external system (e.g., a temporary S3 bucket), it must include a final task to clean up those resources. This task should be configured to run `on_completion` or `on_failure` using Prefect's trigger mechanism.
-   **API Quotas**: When generating code that interacts with rate-limited APIs, use Prefect's server-side concurrency limits to prevent exceeding quotas.

## 3. Stateful Operations

-   **Avoid Local State**: Do not store any state (e.g., last run timestamp, processed IDs) in local files within the sandbox.
-   **Use Prefect for State**: If a workflow needs to track state between runs, use Prefect's own features or an external database. The agent can generate code to query the Prefect API for the status of previous runs if needed.


