import { NextResponse } from "next/server";
import { ChatGroq } from "@langchain/groq";
import {
  SystemMessage,
  HumanMessage,
  AIMessage,
} from "@langchain/core/messages";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You are a helpful general-purpose AI assistant.
Answer clearly and accurately. Explain difficult topics in beginner-friendly
language. Use Markdown headings, lists, and code blocks when useful.
If you are unsure, say so instead of making up information.`;

export async function POST(request) {
  try {
    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: "GROQ_API_KEY is missing. Add it to your .env.local file." },
        { status: 500 }
      );
    }

    const body = await request.json();
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json({ error: "Please send a message." }, { status: 400 });
    }

    const validMessages = body.messages
      .filter((m) =>
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim()
      )
      .slice(-20);

    const history = validMessages.map((m) =>
      m.role === "user" ? new HumanMessage(m.content) : new AIMessage(m.content)
    );

    const model = new ChatGroq({
      apiKey: process.env.GROQ_API_KEY,
      model: "openai/gpt-oss-120b",
      temperature: 0.7,
    });

    const result = await model.invoke([new SystemMessage(SYSTEM_PROMPT), ...history]);
    const answer = typeof result.content === "string"
      ? result.content
      : JSON.stringify(result.content);

    return NextResponse.json({ answer });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "The AI service could not respond. Check your API key and try again." },
      { status: 500 }
    );
  }
}
