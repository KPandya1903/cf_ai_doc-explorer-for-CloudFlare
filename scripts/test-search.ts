// Simple script to test the search endpoint
const WORKER_URL = process.argv[2] || 'https://doc-explorer.kunjspandya.workers.dev';

async function testSearch(query: string) {
  console.log(`\n🔍 Searching for: "${query}"\n`);

  try {
    const response = await fetch(`${WORKER_URL}/search`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, topK: 3 })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${await response.text()}`);
    }

    const data = await response.json() as { results: Array<{
      text: string;
      url: string;
      title: string;
      section: string;
      score: number;
    }> };

    console.log(`Found ${data.results.length} results:\n`);

    data.results.forEach((result, idx) => {
      console.log(`${idx + 1}. ${result.title} - ${result.section}`);
      console.log(`   Score: ${result.score.toFixed(3)}`);
      console.log(`   URL: ${result.url}`);
      console.log(`   Preview: ${result.text.slice(0, 150)}...`);
      console.log('');
    });
  } catch (error) {
    console.error('Search failed:', error);
  }
}

async function main() {
  console.log(`Testing search at: ${WORKER_URL}\n`);

  // Test different queries
  await testSearch('How do I create a Durable Object?');
  await testSearch('What is Vectorize?');
  await testSearch('How do Workers AI work?');
}

main();
