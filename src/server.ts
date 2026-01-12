import { routeAgentRequest, type Schedule } from "agents";

import { getSchedulePrompt } from "agents/schedule";

import { AIChatAgent } from "@cloudflare/ai-chat";
import {
  generateId,
  streamText,
  type StreamTextOnFinishCallback,
  stepCountIs,
  createUIMessageStream,
  convertToModelMessages,
  createUIMessageStreamResponse,
  type ToolSet
} from "ai";
import { google } from "@ai-sdk/google";
import { processToolCalls, cleanupMessages } from "./utils";
import { tools, executions } from "./tools";
// import { env } from "cloudflare:workers";

const model = google("gemini-2.0-flash");
// Cloudflare AI Gateway
// const openai = createOpenAI({
//   apiKey: env.OPENAI_API_KEY,
//   baseURL: env.GATEWAY_BASE_URL,
// });

/**
 * Chat Agent implementation that handles real-time AI chat interactions
 */
export class Chat extends AIChatAgent<Env> {
  /**
   * Handles incoming chat messages and manages the response stream
   */
  async onChatMessage(
    onFinish: StreamTextOnFinishCallback<ToolSet>,
    _options?: { abortSignal?: AbortSignal }
  ) {
    // const mcpConnection = await this.mcp.connect(
    //   "https://path-to-mcp-server/sse"
    // );

    // Collect all tools
    // Note: MCP tools disabled until MCP server is configured
    const allTools = {
      ...tools
      // Uncomment when MCP is configured:
      // ...this.mcp.getAITools()
    };

    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        // Clean up incomplete tool calls to prevent API errors
        const cleanedMessages = cleanupMessages(this.messages);

        // Process any pending tool calls from previous messages
        // This handles human-in-the-loop confirmations for tools
        const processedMessages = await processToolCalls({
          messages: cleanedMessages,
          dataStream: writer,
          tools: allTools,
          executions
        });

        const result = streamText({
          system: `You are a helpful Cloudflare documentation assistant. Help users understand Cloudflare products and APIs.

Provide clear, concise answers with code examples when relevant.`,

          messages: await convertToModelMessages(processedMessages),
          model,
          // Temporarily disable tools for Gemini compatibility
          // tools: allTools,
          onFinish: onFinish as unknown as StreamTextOnFinishCallback<
            typeof allTools
          >
        });

        writer.merge(result.toUIMessageStream());
      }
    });

    return createUIMessageStreamResponse({ stream });
  }
  async executeTask(description: string, _task: Schedule<string>) {
    await this.saveMessages([
      ...this.messages,
      {
        id: generateId(),
        role: "user",
        parts: [
          {
            type: "text",
            text: `Running scheduled task: ${description}`
          }
        ],
        metadata: {
          createdAt: new Date()
        }
      }
    ]);
  }
}

/**
 * Worker entry point that routes incoming requests to the appropriate handler
 */
export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext) {
    const url = new URL(request.url);

    // Embedding endpoint for documentation ingestion
    if (url.pathname === "/embed" && request.method === "POST") {
      try {
        const { text } = await request.json() as { text: string };

        const embeddings = await env.AI.run("@cf/baai/bge-base-en-v1.5", {
          text: [text]
        });

        return Response.json({ embedding: embeddings.data[0] });
      } catch (error) {
        return Response.json(
          { error: `Failed to generate embedding: ${error}` },
          { status: 500 }
        );
      }
    }

    // Vectorize insert endpoint for batch uploads
    if (url.pathname === "/vectorize/insert" && request.method === "POST") {
      try {
        const { chunks } = await request.json() as {
          chunks: Array<{
            id: string;
            embedding: number[];
            text: string;
            metadata: Record<string, string>;
          }>
        };

        const vectors = chunks.map((chunk) => ({
          id: chunk.id,
          values: chunk.embedding,
          metadata: {
            text: chunk.text,
            ...chunk.metadata
          }
        }));

        await env.VECTORIZE.upsert(vectors);

        return Response.json({ success: true, count: vectors.length });
      } catch (error) {
        return Response.json(
          { error: `Failed to insert vectors: ${error}` },
          { status: 500 }
        );
      }
    }

    // Search endpoint for testing vector search
    if (url.pathname === "/search" && request.method === "POST") {
      try {
        const { query, topK = 5 } = await request.json() as { query: string; topK?: number };

        // Generate embedding for query
        const embeddings = await env.AI.run("@cf/baai/bge-base-en-v1.5", {
          text: [query]
        });

        // Search Vectorize
        const results = await env.VECTORIZE.query(embeddings.data[0], {
          topK,
          returnMetadata: "all"
        });

        return Response.json({
          results: results.matches.map(match => ({
            text: match.metadata?.text,
            url: match.metadata?.url,
            title: match.metadata?.title,
            section: match.metadata?.section,
            score: match.score
          }))
        });
      } catch (error) {
        return Response.json(
          { error: `Failed to search: ${error}` },
          { status: 500 }
        );
      }
    }

    if (url.pathname === "/check-open-ai-key") {
      const hasGeminiKey = !!process.env.GOOGLE_GENERATIVE_AI_API_KEY;
      return Response.json({
        success: hasGeminiKey
      });
    }
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      console.error(
        "GOOGLE_GENERATIVE_AI_API_KEY is not set, don't forget to set it locally in .dev.vars, and use `wrangler secret bulk .dev.vars` to upload it to production"
      );
    }
    return (
      // Route the request to our agent or return 404 if not found
      (await routeAgentRequest(request, env)) ||
      new Response("Not found", { status: 404 })
    );
  }
} satisfies ExportedHandler<Env>;
