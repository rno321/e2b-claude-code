
# 🚀 Deployment & Hosting Rules

## 1. Deployment with `prefect.yaml`

-   **Primary Method**: The agent **must** generate a `prefect.yaml` file to define one or more deployments. This is the standard for Prefect 3. [2]
-   **Structure**: The `prefect.yaml` should define the `work_pool` and the specific deployment configurations, including entry points and parameters.
    ```yaml
    # prefect.yaml
    deployments:
      - name: "Web Scraping Flow"
        entrypoint: "flows/scraper.py:web_scraping_flow"
        work_pool:
          name: "my-docker-pool"
        parameters:
          url: "https://example.com"
    ```
-   **Deployment Action**: The agent should instruct the user to run `prefect deploy --all` from the project root within the E2B sandbox to apply the deployments to the connected Prefect backend.

## 2. Handling Infrastructure and Code Location

-   **Work Pools**: The agent must ask the user for the target `work_pool`. For simple, dependency-light tasks, it can suggest a `Prefect Managed` work pool, which requires zero infrastructure setup from the user. [39] For complex cases, it should assume a Docker or Kubernetes-based pool.
-   **Code Storage**: The agent should not assume the code is available locally on the execution infrastructure. It should configure the deployment to pull code from a specified source, like a Git repository. [1]
    ```python
    # Example of a flow definition for remote storage
    from prefect import flow
    from prefect.runner.storage import GitRepository

    my_flow = flow.from_source(
        source=GitRepository(url="https://github.com/my-org/my-repo.git"),
        entrypoint="flows.py:my_flow"
    )
    ```

## 3. State and Persistence

-   **Stateless Sandbox**: Reiterate that the E2B filesystem is ephemeral.
-   **External State**: For any state that must persist (e.g., ETL watermarks, caches), the agent must generate code that uses an external system. The preferred method is to use a Prefect integration with a cloud storage provider (e.g., `prefect-aws` for S3). [40] The credentials for this should be managed via Prefect Blocks.


