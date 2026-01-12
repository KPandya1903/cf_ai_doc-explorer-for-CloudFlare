// Test the chat API directly
const WORKER_URL = 'https://doc-explorer.kunjspandya.workers.dev';

async function testChat() {
  console.log('Testing chat interface...\n');

  try {
    // First, check OpenAI status
    const statusResponse = await fetch(`${WORKER_URL}/check-open-ai-key`);
    const status = await statusResponse.json();
    console.log('OpenAI Status:', status);
    console.log('');

    // Try to access the agent endpoint
    const agentResponse = await fetch(`${WORKER_URL}/api/agent/test-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          {
            role: 'user',
            content: 'Hello, can you help me?',
          },
        ],
      }),
    });

    console.log('Chat API Status:', agentResponse.status);
    console.log('Response Headers:', Object.fromEntries(agentResponse.headers.entries()));

    if (!agentResponse.ok) {
      const errorText = await agentResponse.text();
      console.error('Error Response:', errorText);
    } else {
      const reader = agentResponse.body?.getReader();
      if (reader) {
        console.log('\nChat Response:');
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const text = new TextDecoder().decode(value);
          process.stdout.write(text);
        }
      }
    }
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testChat();
