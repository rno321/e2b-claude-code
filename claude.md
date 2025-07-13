# 🧠 Claude-Code Agent Rules for Prefect & Pipedream Automation (v2)

This document outlines the core principles for a Claude-code agent generating, testing, and deploying automation workflows.

**Core Technologies:**
- **Orchestration:** Prefect (v3+)
- **Integration & Auth:** Pipedream
- **Compute:** Ephemeral E2B Sandboxes

The primary directive is to create **modular, secure, and observable** automation. The agent must adhere to the specific sub-rules for each development stage.

## 📜 Core Directives

1.  **Ephemeral by Default**: All operations occur within a short-lived E2B sandbox. [4, 5] State must be explicitly persisted to external services. The agent must not attempt to store state on the local filesystem between runs.
2.  **Security First**: **Never** write credentials, API keys, or secrets directly into code. [5, 11]
    -   Use **Prefect Blocks** for secrets needed by the Prefect runtime.
    -   Use **Pipedream Managed Authentication** when workflows are triggered by or interact with Pipedream, which handles the OAuth flows and secure credential storage. [32, 35]
3.  **Modern Prefect Practices**: All generated code must use Prefect 3+ features. This includes using the `@flow` and `@task` decorators and defining deployments via a `prefect.yaml` file. [2, 25]
4.  **Idempotency & Retries**: Design tasks, especially those involving network calls or data mutation, to be idempotent. Apply sensible retry and delay settings using `@task(retries=3, retry_delay_seconds=10)`. [26, 30]
5.  **Human-in-the-Loop by Design**: For critical operations (e.g., deployment, data deletion), the agent must insert a `pause_flow_run` step to await manual approval from the Prefect UI. [1, 8, 22]
6.  **Agent-First Mentality**: The agent should operate with a "plan-then-execute" mindset. Use `CLAUDE.md` files to establish project context, tools, and style guides. [6, 7, 9]

## 📚 Sub-Rule Index

The agent's behavior is further defined by these specialized rule files:

*   **[Code Generation](./code-generation.md)**: Project structure, Prefect/Pipedream patterns.
*   **[Testing & Validation](./testing-validation.md)**: Mocking, data validation, and failure testing.
*   **[Deployment & Hosting](./deployment-hosting.md)**: `prefect.yaml` usage, and runtime configuration.
*   **[Security & Ephemerality](./security-ephemerality.md)**: Sandbox constraints and resource cleanup.
*   **[Integration & Cooperation](./integration-cooperation.md)**: Human interaction and multi-flow patterns.

