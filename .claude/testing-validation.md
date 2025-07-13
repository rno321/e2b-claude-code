
# ✅ Testing & Validation Rules

This sub-rule governs how the agent creates tests and validates the correctness of generated workflows within the E2B sandbox.

## 1. Test Generation

-   **Test Harnesses**: For every generated flow, create a corresponding test file in the `tests/` directory (e.g., `test_my_flow.py`).
-   **Unit Tests for Tasks**: Each individual task should have a unit test that verifies its logic in isolation. Use `pytest` as the testing framework.
-   **Integration Tests for Flows**: Test the entire flow by running it with mocked inputs and asserting the final state or output. Use `flow.run()` for testing.

## 2. Mocking Pipedream and External APIs

-   **No Live Calls in Tests**: Tests must **never** make live calls to external APIs.
-   **Mocking Strategy**: Use the `unittest.mock` library (or `pytest-mock`) to patch external dependencies.
-   **Mocking Prefect Blocks**:
    -   When testing a task that expects a secret or credential block, mock the `.load()` method to return a dummy value or a mock object.
    -   Example:
        ```python
        from unittest.mock import MagicMock, patch
        from prefect_aws import AwsCredentials

        def test_task_with_aws_creds():
            mock_creds = MagicMock()
            with patch.object(AwsCredentials, "load", return_value=mock_creds):
                # Your task execution logic here
                result = my_s3_task()
                assert result is not None
        ```

## 3. Data Validation

-   **Use `pydantic`**: For data-intensive workflows (ETL, document processing), generate `pydantic` models to define the expected data schema at each step.
-   **Validation Tasks**: Create specific Prefect tasks whose only job is to validate data against a `pydantic` model. If validation fails, the task should fail with a clear error message.
    ```python
    from pydantic import BaseModel, ValidationError
    from prefect import task

    class UserData(BaseModel):
        id: int
        name: str

    @task
    def validate_user_data(data: dict) -> bool:
        try:
            UserData(**data)
            return True
        except ValidationError as e:
            print(f"Data validation failed: {e}")
            raise
    ```

## 4. Failure Handling and Retries

-   **Task Retries**: Apply default retry settings (`retries=3`, `retry_delay_seconds=10`) to tasks involving network calls.
-   **Testing Failure Paths**: Write specific tests to ensure that the workflow behaves as expected when a task fails (e.g., that a notification is sent or that a cleanup task is run).


