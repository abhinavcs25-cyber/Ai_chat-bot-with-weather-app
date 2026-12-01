"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

function WeatherDetail({ label, value, unit, icon }) {
  return (
    <div className="weather-detail">
      <span className="detail-icon" aria-hidden="true">{icon}</span>
      <div>
        <p className="detail-label">{label}</p>
        <p className="detail-value">{value}{unit && <span>{unit}</span>}</p>
      </div>
    </div>
  );
}

export default function Home() {
  const [locationInput, setLocationInput] = useState("London");
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState("");
  const [locationNotice, setLocationNotice] = useState("");
  const [locationBusy, setLocationBusy] = useState(false);
  const [weatherTarget, setWeatherTarget] = useState({ type: "city", value: "London" });
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const weatherRequestId = useRef(0);

  const loadWeather = useCallback(async (target, quiet = false) => {
    const requestId = ++weatherRequestId.current;
    setWeatherTarget(target);
    if (!quiet) setWeatherLoading(true);
    setWeatherError("");

    try {
      const params = new URLSearchParams();
      if (target.type === "coordinates") {
        params.set("lat", target.latitude);
        params.set("lon", target.longitude);
      } else {
        params.set("location", target.value);
      }

      const response = await fetch(`/api/weather?${params.toString()}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load weather.");
      if (requestId !== weatherRequestId.current) return;
      setWeather(data);
      setLocationInput(data.location.name);
      setLocationNotice(target.type === "coordinates" ? "Using your current location" : "");
    } catch (error) {
      if (requestId === weatherRequestId.current) {
        setWeatherError(error.message || "Could not contact the weather service.");
      }
    } finally {
      if (requestId === weatherRequestId.current) setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeather({ type: "city", value: "London" });

    if (!navigator.geolocation) {
      setLocationNotice("Location detection is unavailable. Search for a city instead.");
      return;
    }

    setLocationNotice("Checking your location...");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => loadWeather({
        type: "coordinates",
        latitude: coords.latitude,
        longitude: coords.longitude,
      }),
      () => setLocationNotice("Location access is unavailable. Showing London instead."),
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 10000 }
    );
  }, [loadWeather]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      loadWeather(weatherTarget, true);
    }, 10 * 60 * 1000);

    return () => window.clearInterval(intervalId);
  }, [loadWeather, weatherTarget]);

  async function searchWeather(event) {
    event.preventDefault();
    const location = locationInput.trim();
    if (location) await loadWeather({ type: "city", value: location });
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setWeatherError("Location detection is unavailable in this browser. Search for a city instead.");
      return;
    }

    setLocationBusy(true);
    setWeatherError("");
    setLocationNotice("Finding your location...");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        setLocationBusy(false);
        await loadWeather({
          type: "coordinates",
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
      },
      (error) => {
        setLocationBusy(false);
        setLocationNotice("");
        setWeatherError(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied. Allow location access in your browser and try again."
            : "Could not determine your location. Search for a city instead."
        );
      },
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 10000 }
    );
  }

  async function sendMessage(event) {
    event.preventDefault();
    const text = chatInput.trim();
    if (!text || chatLoading) return;

    const updated = [...messages, { role: "user", content: text }];
    setMessages(updated);
    setChatInput("");
    setChatError("");
    setChatLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updated, weather }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Request failed.");
      setMessages([...updated, { role: "assistant", content: data.answer }]);
    } catch (error) {
      setChatError(error.message || "Could not contact the AI service.");
    } finally {
      setChatLoading(false);
    }
  }

  const current = weather && weather.current;
  const place = weather && weather.location;

  return (
    <main className="app-shell">
      <div className="app-container">
        <header className="topbar">
          <a className="brand" href="/" aria-label="Skycast home">
            <span className="brand-mark" aria-hidden="true">☼</span>
            <span>skycast<span className="brand-dot">.</span></span>
          </a>
          <span className="topbar-note"><span className="status-dot" /> Live weather, made simple</span>
        </header>

        <section className="intro">
          <p className="eyebrow">YOUR WEATHER, AT A GLANCE</p>
          <h1>A little clarity<br />for <span>the day ahead.</span></h1>
          <p className="intro-copy">Current conditions and a weather-savvy assistant, all in one place.</p>
        </section>

        <form className="search-form" onSubmit={searchWeather}>
          <span className="search-icon" aria-hidden="true">⌕</span>
          <input
            value={locationInput}
            onChange={(event) => setLocationInput(event.target.value)}
            placeholder="Search a city or place"
            aria-label="Search a city or place"
          />
          <button type="submit" disabled={weatherLoading || !locationInput.trim()}>
            {weatherLoading ? "Checking..." : "Search"}
            <span aria-hidden="true"> →</span>
          </button>
        </form>

        <div className="location-tools">
          <p className="location-notice">{locationNotice || "Weather refreshes automatically every 10 minutes."}</p>
          <button type="button" className="location-button" onClick={useMyLocation} disabled={locationBusy || weatherLoading}>
            <span aria-hidden="true">◎</span> {locationBusy ? "Locating..." : "Use my location"}
          </button>
        </div>

        {weatherError && (
          <p role="alert" className="error-banner">{weatherError}</p>
        )}

        <section className="dashboard-grid" aria-label="Weather and assistant">
          <article className="weather-card">
            <div className="card-heading">
              <div>
                <p className="card-kicker">CURRENT WEATHER</p>
                <h2>{place ? `${place.name}, ${place.country}` : "Your location"}</h2>
                {place && <p className="local-time">Local time · {place.localtime}</p>}
              </div>
              <div className="weather-actions">
                <button type="button" className="refresh-button" onClick={() => loadWeather(weatherTarget)} disabled={weatherLoading}>
                  ↻ Refresh
                </button>
                <span className="live-tag"><span className="status-dot" /> LIVE</span>
              </div>
            </div>

            {weatherLoading && !weather ? (
              <div className="weather-placeholder" aria-live="polite">Getting the latest conditions...</div>
            ) : current ? (
              <>
                <div className="current-weather">
                  <img
                    className="condition-icon"
                    src={`https:${current.condition.icon}`}
                    alt=""
                    width="88"
                    height="88"
                  />
                  <div className="temperature">
                    <span>{Math.round(current.temp_c)}</span><sup>°</sup>
                    <span className="temperature-unit">C</span>
                  </div>
                  <p className="condition-text">{current.condition.text}</p>
                  <p className="feels-like">Feels like {Math.round(current.feelslike_c)}°</p>
                </div>

                <div className="detail-grid">
                  <WeatherDetail label="Humidity" value={current.humidity} unit="%" icon="◌" />
                  <WeatherDetail label="Wind" value={Math.round(current.wind_kph)} unit=" km/h" icon="↗" />
                  <WeatherDetail label="UV index" value={current.uv} icon="☼" />
                  <WeatherDetail label="Visibility" value={current.vis_km} unit=" km" icon="◎" />
                </div>
                <p className="updated-at">Weather data updated {current.last_updated} local time</p>
              </>
            ) : (
              <div className="weather-placeholder">Search for a place to see current conditions.</div>
            )}
          </article>

          <section className="assistant-card" aria-label="Weather assistant">
            <div className="assistant-heading">
              <div className="assistant-avatar" aria-hidden="true">✦</div>
              <div>
                <p className="card-kicker">YOUR PERSONAL FORECASTER</p>
                <h2>Ask the sky</h2>
              </div>
              <span className="assistant-online" title="Assistant ready" />
            </div>

            <div className="chat-messages" aria-live="polite">
              {messages.length === 0 && (
                <div className="welcome-message">
                  <p>Hi there! I can help make sense of the weather.</p>
                  <span>Try “What should I wear today?” or ask about the current conditions.</span>
                </div>
              )}
              {messages.map((message, index) => (
                <article key={index} className={`chat-message ${message.role}`}>
                  <span className="message-author">{message.role === "user" ? "YOU" : "SKY ASSISTANT"}</span>
                  <div className="markdown-content"><ReactMarkdown>{message.content}</ReactMarkdown></div>
                </article>
              ))}
              {chatLoading && <p className="thinking" aria-live="polite">Thinking about the weather...</p>}
              {chatError && <p role="alert" className="chat-error">{chatError}</p>}
            </div>

            <form className="chat-form" onSubmit={sendMessage}>
              <input
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                placeholder="Ask a weather question..."
                aria-label="Ask the weather assistant"
              />
              <button type="submit" aria-label="Send message" disabled={chatLoading || !chatInput.trim()}>
                ↑
              </button>
            </form>
            <p className="assistant-footnote">Weather answers are based on current conditions, not a forecast.</p>
          </section>
        </section>

        <footer className="page-footer">
          <span>Made for brighter days.</span>
          <span>Weather data by WeatherAPI.com</span>
        </footer>
      </div>
    </main>
  );
}
