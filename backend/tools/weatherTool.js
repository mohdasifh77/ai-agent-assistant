// weatherTool.js
const fetch = (...args) => import('node-fetch').then(({default: f}) => f(...args));

const weatherTool = {
  name: 'get_weather',
  async execute({ location }) {
    try {
      // Using Open-Meteo (completely free, no API key)
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=en&format=json`;
      const geoResp = await fetch(geoUrl);
      const geoData = await geoResp.json();

      if (!geoData.results?.length) {
        return { error: `Location not found: "${location}"` };
      }

      const { latitude, longitude, name, country, timezone } = geoData.results[0];

      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m&timezone=${timezone}&forecast_days=1`;
      const weatherResp = await fetch(weatherUrl);
      const weatherData = await weatherResp.json();

      const current = weatherData.current;
      const weatherCodes = {
        0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
        45: 'Foggy', 48: 'Icy fog', 51: 'Light drizzle', 53: 'Moderate drizzle',
        55: 'Dense drizzle', 61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
        71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
        80: 'Slight showers', 81: 'Moderate showers', 82: 'Violent showers',
        95: 'Thunderstorm', 99: 'Thunderstorm with hail'
      };

      return {
        location: `${name}, ${country}`,
        temperature_celsius: current.temperature_2m,
        temperature_fahrenheit: Math.round(current.temperature_2m * 9/5 + 32),
        feels_like_celsius: current.apparent_temperature,
        humidity_percent: current.relative_humidity_2m,
        condition: weatherCodes[current.weather_code] || 'Unknown',
        wind_speed_kmh: current.wind_speed_10m,
        timezone,
        timestamp: current.time
      };
    } catch (error) {
      return { error: `Weather lookup failed: ${error.message}` };
    }
  }
};

module.exports = weatherTool;
