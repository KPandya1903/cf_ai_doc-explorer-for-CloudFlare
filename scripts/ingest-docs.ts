import * as cheerio from 'cheerio';

interface DocChunk {
  id: string;
  text: string;
  metadata: {
    title: string;
    url: string;
    category: string;
    section: string;
  };
}

const CLOUDFLARE_DOCS_URLS = [
  'https://developers.cloudflare.com/workers/',
  'https://developers.cloudflare.com/durable-objects/',
  'https://developers.cloudflare.com/workflows/',
  'https://developers.cloudflare.com/agents/',
  'https://developers.cloudflare.com/vectorize/',
  'https://developers.cloudflare.com/workers-ai/',
  'https://developers.cloudflare.com/pages/',
  // Add more key documentation pages
];

async function scrapeAndChunk(url: string): Promise<DocChunk[]> {
  const response = await fetch(url);
  const html = await response.text();
  const $ = cheerio.load(html);
  
  const chunks: DocChunk[] = [];
  let chunkId = 0;
  
  // Extract title
  const title = $('h1').first().text();
  const category = url.split('/')[3] || 'general';
  
  // Process each section
  $('h2, h3').each((i, elem) => {
    const section = $(elem).text();
    let content = '';
    
    // Get content until next heading
    $(elem).nextUntil('h2, h3').each((j, contentElem) => {
      content += $(contentElem).text() + '\n';
      
      // Also capture code blocks
      $(contentElem).find('code, pre').each((k, codeElem) => {
        content += $(codeElem).text() + '\n';
      });
    });
    
    if (content.trim()) {
      chunks.push({
        id: `${url}-${chunkId++}`,
        text: `${section}\n\n${content.trim()}`,
        metadata: {
          title,
          url,
          category,
          section
        }
      });
    }
  });
  
  return chunks;
}

async function generateEmbeddings(chunks: DocChunk[], workerUrl: string) {
  const embeddings = [];

  console.log(`Generating embeddings for ${chunks.length} chunks...`);

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    try {
      const response = await fetch(`${workerUrl}/embed`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: chunk.text })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }

      const { embedding } = await response.json() as { embedding: number[] };
      embeddings.push({ ...chunk, embedding });

      // Progress indicator
      if ((i + 1) % 10 === 0) {
        console.log(`  Processed ${i + 1}/${chunks.length} chunks`);
      }

      // Rate limiting: small delay between requests
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`Failed to generate embedding for chunk ${chunk.id}:`, error);
      // Continue with other chunks even if one fails
    }
  }

  return embeddings;
}

async function uploadToVectorize(chunks: any[], workerUrl: string, batchSize = 100) {
  console.log(`Uploading ${chunks.length} vectors to Vectorize in batches of ${batchSize}...`);

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);

    try {
      const response = await fetch(`${workerUrl}/vectorize/insert`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ chunks: batch })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }

      const result = await response.json() as { success: boolean; count: number };
      console.log(`  Uploaded batch ${Math.floor(i / batchSize) + 1}: ${result.count} vectors`);
    } catch (error) {
      console.error(`Failed to upload batch starting at ${i}:`, error);
      throw error;
    }
  }
}

// Run ingestion
async function main() {
  // Get worker URL from command line args or environment
  const workerUrl = process.argv[2] || process.env.WORKER_URL;

  if (!workerUrl) {
    console.error('Error: Worker URL is required');
    console.error('Usage: node ingest-docs.js <WORKER_URL>');
    console.error('Example: node ingest-docs.js https://doc-explorer.your-subdomain.workers.dev');
    console.error('Or set WORKER_URL environment variable');
    process.exit(1);
  }

  console.log(`Starting documentation ingestion...`);
  console.log(`Worker URL: ${workerUrl}\n`);

  const allChunks: DocChunk[] = [];

  for (const url of CLOUDFLARE_DOCS_URLS) {
    console.log(`Scraping ${url}...`);
    try {
      const chunks = await scrapeAndChunk(url);
      allChunks.push(...chunks);
      console.log(`  Found ${chunks.length} chunks`);
    } catch (error) {
      console.error(`  Failed to scrape ${url}:`, error);
      // Continue with other URLs
    }
  }

  console.log(`\nTotal scraped: ${allChunks.length} chunks\n`);

  if (allChunks.length === 0) {
    console.error('No chunks scraped. Exiting.');
    process.exit(1);
  }

  // Generate embeddings and upload to Vectorize
  const withEmbeddings = await generateEmbeddings(allChunks, workerUrl);

  console.log(`\nSuccessfully generated ${withEmbeddings.length} embeddings\n`);

  if (withEmbeddings.length === 0) {
    console.error('No embeddings generated. Exiting.');
    process.exit(1);
  }

  // Upload to Vectorize (batch operation)
  await uploadToVectorize(withEmbeddings, workerUrl);

  console.log('\n✅ Done! Documentation ingested successfully.');
  console.log(`Total vectors uploaded: ${withEmbeddings.length}`);
}

main().catch((error) => {
  console.error('\n❌ Ingestion failed:', error);
  process.exit(1);
});