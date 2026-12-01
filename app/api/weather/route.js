import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request) {
  const searchParams = request.nextUrl.searchParams;
  const hasCoordinates = searchParams.has("lat") || searchParams.has("lon");
  let query;

  if (hasCoordinates) {
    const latitude = Number(searchParams.get("lat"));
    const longitude = Number(searchParams.get("lon"));
    if (
      !searchParams.has("lat") ||
      !searchParams.has("lon") ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return NextResponse.json(
        { error: "Provide valid latitude and longitude coordinates." },
        { status: 400 }
      );
    }
    query = `${latitude},${longitude}`;
  } else {
    const location = searchParams.get("location")?.trim();
    if (!location || location.length > 100) {
      return NextResponse.json(
        { error: "Enter a location with between 1 and 100 characters." },
        { status: 400 }
      );
    }
    query = location;
  }

  const apiKey = process.env.WEATHER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "WEATHER_API_KEY is missing. Add it to your .env.local file." },
      { status: 500 }
    );
  }

  const url = new URL("https://api.weatherapi.com/v1/current.json");
  url.searchParams.set("key", apiKey);
  url.searchParams.set("q", query);

  try {
    const response = await fetch(url, { cache: "no-store" });
    const data = await response.json();

    if (!response.ok) {
      const message = data.error?.message || "The weather service could not find that location.";
      return NextResponse.json(
        { error: message },
        { status: response.status === 400 ? 404 : 502 }
      );
    }

    return NextResponse.json({
      location: data.location,
      current: data.current,
    });
  } catch (error) {
    console.error("Weather API error:", error);
    return NextResponse.json(
      { error: "Could not reach the weather service. Please try again." },
      { status: 502 }
    );
  }
}
