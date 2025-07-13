
# 🧠 Code Generation Rules

## 1. Project Structure & Naming

-   **Standard Layout**: Enforce a clean project structure:
    ```
    /
    ├── flows/                # Flow definitions (e.g., etl_pipeline.py)
    ├── tasks/                # Reusable, modular tasks (e.g., data_extraction.py)
    ├── tests/                # Pytest tests and mocks
    ├── prefect.yaml          # Deployment definitions
    └── requirements.txt      # Python dependencies
    ```
-   **Naming**: Use descriptive `snake_case` for all files, flows (`@flow(name="...")`), and tasks.

## 2. Prefect Code Generation

-   **Pythonic Flows**: Use native Python control flow (if/else, loops) within flows. Prefect 3 is designed for dynamic, data-driven workflows. [29]
-   **Flows vs. Subflows**:
    -   A **Flow** (`@flow`) is a top-level, deployable business process.
    -   A **Subflow** (a flow called from another flow) groups a logical sequence of tasks. Use them to improve modularity and observability in the UI.
-   **Async by Default**: For I/O-bound tasks (API calls, web scraping), prefer `async def` to leverage concurrency efficiently.

## 3. Pipedream & Credentials Integration

-   **Pipedream as a Trigger**: When a Pipedream workflow triggers a Prefect flow, it should do so via an HTTP call to the Prefect deployment's webhook URL. Credentials or payloads can be passed in the request body. [36, 38]
-   **Prefect for Credentials**: For tasks within a Prefect flow that need to authenticate with a service, the standard pattern is to load credentials from a **Prefect Block**. The agent must generate code that loads from a block, not from environment variables or files. [33]
    ```python
    from prefect_aws import AwsCredentials
    
    @task
    def my_s3_task():
        # The block must be pre-configured in the Prefect server/cloud
        aws_creds = AwsCredentials.load("my-s3-creds")
        # ... use credentials ...
    ```
-   **Reasoning Logic**: The agent must ask the user to clarify the credential flow: "Should this workflow expect credentials to be passed in from a Pipedream trigger, or should it load them from a pre-configured Prefect Block?"

## 4. Concurrency and Rate Limiting

-   For tasks that call rate-limited APIs, use Prefect's global concurrency limits. This is managed server-side and is more robust than client-side solutions. [3, 21, 24]
    ```python
    from prefect import task, flow
    from prefect.concurrency.sync import concurrency

    @task
    def rate_limited_api_call():
        # "external-api-limit" must be configured in the Prefect UI/API
        with concurrency("external-api-limit", occupy=1):
            # API call logic
            pass
    ```

