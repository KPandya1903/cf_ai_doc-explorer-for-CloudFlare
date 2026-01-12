# 🤖 Cloudflare AI Documentation Explorer

A production-ready semantic documentation search and AI chat system built on Cloudflare's edge infrastructure. Search through Cloudflare documentation using natural language and get AI-powered answers with context-aware responses.

## 🚀 Live Demo

**Production URL**: [https://doc-explorer.kunjspandya.workers.dev](https://doc-explorer.kunjspandya.workers.dev)

## ✨ Features

- **🔍 Semantic Search**: Vector-based documentation search powered by Cloudflare Vectorize
- **💬 AI Chat Interface**: Interactive chat with Google Gemini 2.0 Flash
- **⚡ Edge Computing**: Deployed on Cloudflare Workers for global low-latency access
- **🎨 Modern UI**: React-based interface with dark/light theme support
- **📊 Real-time Streaming**: Streaming AI responses for better UX
- **🔧 Tool System**: Extensible tool invocation with human-in-the-loop confirmations
- **💾 Persistent Storage**: Chat history saved with Durable Objects
- **📈 Vector Database**: 25+ indexed documentation chunks with BGE embeddings

## 🏗️ Architecture

\`\`\`
User Query
    ↓
[React Frontend]
    ↓
[Cloudflare Worker]
    ↓
┌────────────────┬─────────────────┬──────────────────┐
│  Workers AI    │   Vectorize     │  Gemini 2.0      │
│  (Embeddings)  │  (Vector DB)    │  (Chat AI)       │
└────────────────┴─────────────────┴──────────────────┘
\`\`\`

## 🛠️ Tech Stack

### Infrastructure
- **Cloudflare Workers** - Serverless edge compute
- **Durable Objects** - Stateful chat sessions with SQLite
- **Vectorize** - Vector database (768-dimensional embeddings)
- **Workers AI** - BGE-base-en-v1.5 embeddings model

### AI/ML
- **Google Gemini 2.0 Flash** - Chat model
- **Vercel AI SDK** - Streaming and tool handling
- **BGE Embeddings** - Semantic search

### Frontend
- **React 19** - UI framework
- **Vite** - Build tool
- **Tailwind CSS 4** - Styling
- **Radix UI** - Accessible components
- **Marked + Highlight.js** - Markdown rendering with syntax highlighting

## 📦 Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- [Cloudflare Account](https://dash.cloudflare.com/sign-up)
- [Google AI API Key](https://ai.google.dev/) (for Gemini)
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/)

## 🚀 Quick Start

### 1. Clone the Repository

\`\`\`bash
git clone https://github.com/KPandya1903/cf_ai_doc-explorer-for-CloudFlare.git
cd cf_ai_doc-explorer-for-CloudFlare
\`\`\`

### 2. Install Dependencies

\`\`\`bash
npm install
\`\`\`

### 3. Set Up Environment Variables

Create a \`.dev.vars\` file in the project root:

\`\`\`env
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here
\`\`\`

To get a Gemini API key:
1. Visit [Google AI Studio](https://ai.google.dev/)
2. Click "Get API Key"
3. Copy your key and paste it in \`.dev.vars\`

### 4. Create Vectorize Index

\`\`\`bash
npx wrangler vectorize create cloudflare-docs --dimensions=768 --metric=cosine
\`\`\`

### 5. Run Locally

\`\`\`bash
npm run dev
\`\`\`

Visit [http://localhost:5173](http://localhost:5173) to see the app running locally.

**Note**: Vectorize doesn't work in local development. To test semantic search locally, add \`"remote": true\` to the vectorize binding in \`wrangler.jsonc\`:

\`\`\`json
"vectorize": [{
  "binding": "VECTORIZE",
  "index_name": "cloudflare-docs",
  "remote": true
}]
\`\`\`

### 6. Deploy to Cloudflare

#### a. Set up workers.dev subdomain

Visit your [Cloudflare Workers dashboard](https://dash.cloudflare.com) to automatically create your workers.dev subdomain.

#### b. Configure secrets

\`\`\`bash
npx wrangler secret put GOOGLE_GENERATIVE_AI_API_KEY
# Paste your Gemini API key when prompted
\`\`\`

#### c. Deploy

\`\`\`bash
npm run deploy
\`\`\`

Take note of your deployment URL (e.g., \`https://your-project.your-subdomain.workers.dev\`)

### 7. Ingest Documentation

\`\`\`bash
npm run ingest https://your-project.your-subdomain.workers.dev
\`\`\`

This will:
- Scrape Cloudflare documentation from configured sources
- Split content into semantic chunks
- Generate embeddings using Workers AI
- Upload vectors to Vectorize (takes ~2-5 minutes for 100+ chunks)

## 📁 Project Structure

\`\`\`
cf_ai_doc-explorer/
├── src/
│   ├── server.ts              # Cloudflare Worker + Durable Object
│   ├── app.tsx                # React chat interface
│   ├── tools.ts               # AI tool definitions
│   ├── client.tsx             # Client entry point
│   └── components/            # React components
├── scripts/
│   ├── ingest-docs.ts         # Documentation scraper
│   └── test-search.ts         # Search functionality tester
├── wrangler.jsonc             # Cloudflare configuration
├── package.json               # Dependencies
└── README.md                  # This file
\`\`\`

## 🔌 API Endpoints

### POST /search
Semantic search across documentation

**Request:**
\`\`\`json
{
  "query": "How do I use Durable Objects?",
  "topK": 5
}
\`\`\`

**Response:**
\`\`\`json
{
  "results": [
    {
      "id": "doc-1",
      "score": 0.82,
      "metadata": {
        "title": "Durable Objects",
        "url": "https://developers.cloudflare.com/durable-objects/"
      }
    }
  ]
}
\`\`\`

### POST /embed
Generate embeddings for text

**Request:**
\`\`\`json
{
  "text": "Your text here"
}
\`\`\`

**Response:**
\`\`\`json
{
  "embedding": [0.034, 0.027, ...]  // 768-dimensional vector
}
\`\`\`

### POST /vectorize/insert
Batch upload vectors

**Request:**
\`\`\`json
{
  "chunks": [
    {
      "id": "doc-1",
      "text": "...",
      "embedding": [...],
      "metadata": {...}
    }
  ]
}
\`\`\`

### GET /
Serves the React chat interface

## 🧪 Testing

### Run Tests
\`\`\`bash
npm test
\`\`\`

### Test Search Endpoint
\`\`\`bash
npm run test:search
\`\`\`

Or manually:
\`\`\`bash
curl -X POST https://doc-explorer.kunjspandya.workers.dev/search \
  -H "Content-Type: application/json" \
  -d '{"query": "What is Vectorize?", "topK": 5}'
\`\`\`

### Type Checking
\`\`\`bash
npm run types
\`\`\`

### Linting & Formatting
\`\`\`bash
npm run check
npm run format
\`\`\`

## 🎨 Customization

### Add More Documentation Sources

Edit \`scripts/ingest-docs.ts\`:

\`\`\`typescript
const CLOUDFLARE_DOCS_URLS = [
  'https://developers.cloudflare.com/workers/',
  'https://developers.cloudflare.com/YOUR-NEW-SECTION/',
  // Add more URLs...
];
\`\`\`

Then re-run ingestion:
\`\`\`bash
npm run ingest https://your-deployment-url.workers.dev
\`\`\`

### Modify Search Parameters

In \`src/server.ts\`, adjust:
- \`topK\`: Number of results returned (default: 5)
- \`returnMetadata\`: What metadata to include

### Add Custom Tools

Define new tools in \`src/tools.ts\`:

\`\`\`typescript
const myCustomTool = tool({
  description: "Description of what your tool does",
  inputSchema: z.object({
    param: z.string()
  }),
  execute: async ({ param }) => {
    // Your tool logic
    return "Tool result";
  }
});

export const tools = {
  ...existingTools,
  myCustomTool
};
\`\`\`

### Switch AI Models

The project uses Google Gemini by default. To switch back to OpenAI or use other providers:

1. Install provider SDK:
\`\`\`bash
npm install @ai-sdk/openai
\`\`\`

2. Update \`src/server.ts\`:
\`\`\`typescript
import { openai } from '@ai-sdk/openai';
const model = openai('gpt-4o');
\`\`\`

## 📊 Current Documentation Index

The system currently indexes 25 chunks covering:
- Cloudflare Workers (1 chunk)
- Durable Objects (5 chunks)
- Workflows (5 chunks)
- Agents (2 chunks)
- Vectorize (5 chunks)
- Workers AI (3 chunks)
- Pages (4 chunks)

## 🚦 Performance Metrics

- **Worker Startup Time**: ~70ms cold start
- **Search Latency**: 200-400ms (embedding + search)
- **Embedding Generation**: ~100ms per chunk
- **Similarity Scores**: 0.75-0.92 for relevant results
- **Bundle Size**: 1.5MB → 285KB (gzipped)

## 🔧 Troubleshooting

### "Vectorize needs to be run remotely" error
This is expected in local development. Either:
- Deploy to Cloudflare, or
- Add \`"remote": true\` to vectorize binding in \`wrangler.jsonc\`

### "jsonSchema not initialized" error
This has been fixed in the latest version. The MCP tools initialization has been corrected.

### Chat not responding
Check that your Gemini API key is set correctly:
\`\`\`bash
curl -s http://localhost:5173/check-open-ai-key
\`\`\`

Should return: \`{"success":true}\`

## 📚 Documentation

- [Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [Vectorize](https://developers.cloudflare.com/vectorize/)
- [Workers AI](https://developers.cloudflare.com/workers-ai/)
- [Vercel AI SDK](https://sdk.vercel.ai/docs)
- [Google Gemini API](https://ai.google.dev/docs)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT

## 🙏 Acknowledgments

- Built with [Cloudflare Workers](https://workers.cloudflare.com/)
- Powered by [Google Gemini](https://ai.google.dev/)
- UI components from [Radix UI](https://www.radix-ui.com/)
- Based on [Cloudflare Agents Starter](https://github.com/cloudflare/agents-starter)

## 📞 Support

For issues and questions:
- Open an issue on [GitHub](https://github.com/KPandya1903/cf_ai_doc-explorer-for-CloudFlare/issues)
- Check [Cloudflare Developers Discord](https://discord.gg/cloudflaredev)

---

**Live Demo**: [https://doc-explorer.kunjspandya.workers.dev](https://doc-explorer.kunjspandya.workers.dev)

Built with ❤️ using Cloudflare's edge infrastructure
