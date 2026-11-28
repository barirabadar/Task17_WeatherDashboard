const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");
const errorMessage = document.getElementById("errorMessage");
const loadingMessage = document.getElementById("loadingMessage");
function getWeatherInfo(code) {
    if (code === 0) {
        return { condition: "Clear Sky", icon: "☀️", background: "sunny" };
    }
    if (code === 1 || code === 2) {
        return { condition: "Mainly Clear", icon: "🌤️", background: "sunny" };
    }
    if (code === 3) {
        return { condition: "Cloudy", icon: "☁️", background: "cloudy" };
    }
    if ([45, 48].includes(code)) {
        return { condition: "Foggy", icon: "🌫️", background: "cloudy" };
    }
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
        return { condition: "Rainy", icon: "🌧️", background: "rainy" };
    }
    if ([71, 73, 75, 77, 85, 86].includes(code)) {
        return { condition: "Snowy", icon: "❄️", background: "snowy" };
    }
    if ([95, 96, 99].includes(code)) {
        return { condition: "Thunderstorm", icon: "⛈️", background: "rainy" };
    }
    return { condition: "Unknown", icon: "🌡️", background: "cloudy" };
}
async function searchCity(city) {
    errorMessage.textContent = "";
    loadingMessage.textContent = "Searching weather...";
    try {
        const geoURL =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
        const geoResponse = await fetch(geoURL);
        if (!geoResponse.ok) {
            throw new Error("Unable to search city.");
        }
        const geoData = await geoResponse.json();
        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found! Please enter a valid city name.");
        }
        const place = geoData.results[0];
        await getWeather(
            place.latitude,
            place.longitude,
            place.name,
            place.country
        );
    } catch (error) {
        errorMessage.textContent = error.message;
    } finally {
        loadingMessage.textContent = "";
    }
}
async function getWeather(latitude, longitude, city, country) {
    try {
        const weatherURL =
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=3`;
        const response = await fetch(weatherURL);
        if (!response.ok) {
            throw new Error("Unable to fetch weather information.");
        }
        const data = await response.json();
        displayWeather(data, city, country);
        displayForecast(data.daily);
    } catch (error) {
        errorMessage.textContent = error.message;
    }
}
function displayWeather(data, city, country) {
    const current = data.current;
    const weather = getWeatherInfo(current.weather_code);
    document.getElementById("cityName").textContent =
        `${city}, ${country}`;
    document.getElementById("date").textContent =
        new Date(current.time).toLocaleString("en-US", {
            weekday: "long",
            day: "numeric",
            month: "long",
            hour: "2-digit",
            minute: "2-digit"
        });
    document.getElementById("temperature").textContent =
        `${Math.round(current.temperature_2m)}°C`;
    document.getElementById("weatherCondition").textContent =
        weather.condition;
    document.getElementById("weatherIcon").textContent =
        current.is_day ? weather.icon : "🌙";
    document.getElementById("humidity").textContent =
        `${current.relative_humidity_2m}%`;
    document.getElementById("wind").textContent =
        `${current.wind_speed_10m} km/h`;
    document.getElementById("feelsLike").textContent =
        `${Math.round(current.apparent_temperature)}°C`;
    document.body.className =
        current.is_day ? weather.background : "night";
}
function displayForecast(daily) {
    const forecastContainer =
        document.getElementById("forecastContainer");
    forecastContainer.innerHTML = "";
    daily.time.forEach((date, index) => {
        const weather = getWeatherInfo(
            daily.weather_code[index]
        );
        const forecastDate = new Date(date + "T00:00:00");
        const day = forecastDate.toLocaleDateString("en-US", {
            weekday: "long"
        });
        const card = document.createElement("div");
        card.className = "forecast-card";
        card.innerHTML = `
            <h3>${day}</h3>
            <div class="icon">${weather.icon}</div>
            <p>${weather.condition}</p>
            <h3>
                ${Math.round(daily.temperature_2m_max[index])}°C
                /
                ${Math.round(daily.temperature_2m_min[index])}°C
            </h3>
            <p>Max / Min</p>
        `;
        forecastContainer.appendChild(card);
    });
}
searchBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();
    if (city === "") {
        errorMessage.textContent = "Please enter a city name.";
        return;
    }
    searchCity(city);
});
cityInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        searchBtn.click();
    }
});
locationBtn.addEventListener("click", () => {
    errorMessage.textContent = "";
    if (!navigator.geolocation) {
        errorMessage.textContent =
            "Geolocation is not supported by your browser.";
        return;
    }
    loadingMessage.textContent = "Getting your location...";
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;
            loadingMessage.textContent = "Loading weather...";
            try {
                const response = await fetch(
                    `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&language=en&format=json`
                );
                if (!response.ok) {
                    throw new Error("Unable to identify your location.");
                }
                const result = await response.json();
                const place = result.results?.[0];
                if (!place) {
                    throw new Error("Unable to identify your city.");
                }
                await getWeather(
                    latitude,
                    longitude,
                    place.name,
                    place.country
                );
            } catch (error) {
                errorMessage.textContent = error.message;
            } finally {
                loadingMessage.textContent = "";
            }
        },
        (error) => {
            loadingMessage.textContent = "";
            errorMessage.textContent =
                "Location access denied or unavailable. Please allow location access.";
        }
    );
});
searchCity("Lahore");
