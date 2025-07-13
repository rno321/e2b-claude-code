
# 🤝 Integration & Cooperation Rules

This sub-rule defines patterns for how the agent interacts with humans and other automated systems.

## 1. Human-in-the-Loop

-   **Approval Steps**: For critical actions (e.g., deploying to production, deleting data), the agent must insert a manual approval step. This is achieved with a `pause_flow_run` call, which waits for a human to resume it from the Prefect UI.
    ```python
    from prefect import task, flow
    from prefect.runtime import flow_run

    @task
    def get_approval(message: str):
        # Pauses indefinitely until resumed from the UI
        flow_run.pause(wait_for_input=True)

    @flow
    def critical_flow():
        # ... some steps
        get_approval(message="Ready to deploy to production. Please review and resume.")
        # ... deployment steps
    ```
-   **Clear Feedback**: When the agent requires user input, it must present a clear, concise question and provide examples of expected answers.

## 2. Event-Driven Workflows

-   **Pipedream as the Trigger**: The primary pattern for event-driven automation is a Pipedream workflow acting as the trigger. The Pipedream workflow can listen for events (e.g., a new email, a webhook) and then trigger the appropriate Prefect flow via a REST API call to the Prefect Cloud `/deployments/{id}/run` endpoint.
-   **Agent's Role**: The agent's responsibility is to:
    1.  Generate the Prefect flow that will be triggered.
    2.  Provide the user with the exact `curl` command or API call details needed to trigger the flow from Pipedream, including how to pass parameters.

## 3. Multi-Agent/Multi-Flow Collaboration

-   **Chaining Flows**: To chain workflows, one Prefect flow can trigger another by making an API call to the Prefect Cloud API at the end of its run.
-   **Decoupled Communication**: The preferred method for communication between independent flows is via an external, persistent message queue (e.g., RabbitMQ, AWS SQS) or by writing to a shared storage location (e.g., S3) that a second flow polls.
-   **Agent Reasoning**: When a task requires chaining, the agent should propose a decoupled architecture and explain the benefits (e.g., resilience, separation of concerns). It should then generate the code for one of the flows and provide instructions on how to create the second one to complete the chain.


