# Skycast

A weather dashboard with live current conditions from WeatherAPI.com and a weather assistant powered by Groq, built with Next.js, React, Tailwind CSS, and LangChain.js.

## Requirements
- Node.js 18.17 or newer
- A WeatherAPI key: https://www.weatherapi.com/
- A Groq API key: https://console.groq.com/keys

## Run locally
1. Open the project folder in VS Code.
2. Install packages:

   ```bash
   npm install
   ```

3. Create `.env.local` beside `package.json` and add your API keys:

   ```env
   WEATHER_API_KEY=your_weatherapi_key
   GROQ_API_KEY=your_groq_api_key
   ```

4. Start the app:

   ```bash
   npm run dev
   ```

5. Open http://localhost:3000

## Features
- Search for a city or place and view live current conditions
- Detect the browser's current location after permission is granted
- Refresh current conditions manually or automatically every 10 minutes
- Weather details include temperature, humidity, wind, UV index, and visibility
- Weather assistant answers using the displayed current conditions
- API keys stay on the server and are not exposed in browser requests
- Responsive layout, loading indicators, and API error messages

The assistant uses current conditions, not forecast data. Do not upload `.env.local` or real API keys; `.env.local` is excluded by `.gitignore`.

Location detection requires browser permission and a secure context (HTTPS, or localhost during development). If permission is denied, use the city search instead.
