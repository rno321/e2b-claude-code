# /// script
# dependencies = [
#     "prefect",
#     "prefect-cloud"
# ]
# ///

"""
Customer Processing Workflow

A Prefect workflow that demonstrates parallel task execution using .map()
to process multiple customer records concurrently.
"""
from prefect import flow, task
import random
from typing import List

@task(task_run_name="Get Customer IDs")
def get_customer_ids() -> List[str]:
    """
    Fetch customer IDs from a database or API.
    """
    # Simulate fetching 10 random customer IDs from range 0-99
    # In production, this would be a database query or API call
    customer_numbers = random.choices(range(100), k=10)
    return [f"customer{n}" for n in customer_numbers]

@task(task_run_name="Process Customer IDs")
def process_customer(customer_id: str) -> str:
    """
    Process a single customer record.
    """
    # Simulate customer processing logic
    # In production, this might involve database updates, API calls,
    # data transformations, or business rule processing
    return f"Processed id: {customer_id}"

@flow
def main() -> List[str]:
    """
    Main customer processing workflow.
    """
    # Step 1: Fetch all customer IDs that need processing
    customer_ids = get_customer_ids()
    
    # Step 2: Process each customer in parallel using .map()
    # This creates one task run per customer ID, executed concurrently
    results = process_customer.map(customer_ids)
    
    # Step 3: Return aggregated results
    return results


if __name__ == "__main__":
    # Deploy the workflow with scheduling configuration
    main.serve(
        name="my-first-deployment",
        cron="14 14 * * *"  # Run every day at 2:14 PM
    )