import { NextResponse } from "next/server";
import { ChatGroq } from "@langchain/groq";
import {
  SystemMessage,
  HumanMessage,
  AIMessage,
} from "@langchain/core/messages";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You are a helpful, friendly weather assistant.
Answer clearly and accurately. Use the live weather context when it is provided,
but distinguish current conditions from a forecast. This app only has current
weather data, so do not invent future conditions. If a location has not been
searched, ask which location the user means. Explain weather concepts in
beginner-friendly language and say when you are unsure.`;

function getWeatherContext(weather) {
  const place = weather?.location;
  const current = weather?.current;
  if (!place || !current || typeof place.name !== "string") return "";

  const condition = current.condition?.text;
  const temperature = Number(current.temp_c);
  const feelsLike = Number(current.feelslike_c);
  const humidity = Number(current.humidity);
  const wind = Number(current.wind_kph);

  return `\n\nCurrent observed conditions for ${place.name}${typeof place.country === "string" ? `, ${place.country}` : ""}${typeof place.localtime === "string" ? ` at ${place.localtime}` : ""}: ${typeof condition === "string" ? condition : "condition unavailable"}; ${Number.isFinite(temperature) ? `${temperature}°C` : "temperature unavailable"}; feels like ${Number.isFinite(feelsLike) ? `${feelsLike}°C` : "unavailable"}; humidity ${Number.isFinite(humidity) ? `${humidity}%` : "unavailable"}; wind ${Number.isFinite(wind) ? `${wind} km/h` : "unavailable"}. This is current-conditions data, not a forecast.`;
}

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

    const systemPrompt = `${SYSTEM_PROMPT}${getWeatherContext(body.weather)}`;
    const result = await model.invoke([new SystemMessage(systemPrompt), ...history]);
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
