import { Daytona } from '@daytonaio/sdk';


async function main() {
  // Initialize the Daytona client
  const daytona = new Daytona();

  // Create a new sandbox
  const sandbox = await daytona.create({
    language: 'typescript',
    envVars: { NODE_ENV: 'development' , TEST_KEY: 'test' }
  });

  // Execute a command
  const response = await sandbox.process.executeCommand('echo $TEST_KEY');
  console.log(response.result);
}

main().catch(console.error);