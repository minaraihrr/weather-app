import './style.css'

// 都市情報の型定義
interface Location {
  name: string
  latitude: number
  longitude: number
  country: string
}

// APIから返ってくる日別天気データの型定義
interface DailyWeatherResponse {
  daily: {
    time: string[]
    weather_code: number[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    precipitation_probability_max: number[]
    relative_humidity_2m_mean: number[]
    wind_speed_10m_mean: number[]
  }
}

// 画面表示に使う日別サマリーの型定義
interface DailyForecast {
  label: '昨日' | '今日' | '明日'
  date: string
  weatherCode: number
  minTemp: number
  maxTemp: number
  precipitationProbability: number
  humidity: number
  windSpeed: number
}

// 都市名から座標を取得する関数
async function getCoordinates(cityName: string): Promise<Location> {
  const encodedCityName = encodeURIComponent(cityName)
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodedCityName}&count=1&language=ja`
  
  const response = await fetch(url)
  const data = await response.json()
  
  if (!data.results || data.results.length === 0) {
    throw new Error(`都市 "${cityName}" が見つかりません`)
  }
  
  return data.results[0]
}

// 座標から天気を取得する関数
async function getWeather(
  latitude: number,
  longitude: number
): Promise<DailyForecast[]> {
  const dailyVariables = [
    'weather_code',
    'temperature_2m_max',
    'temperature_2m_min',
    'precipitation_probability_max',
    'relative_humidity_2m_mean',
    'wind_speed_10m_mean',
  ].join(',')

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&daily=${dailyVariables}&temperature_unit=celsius&wind_speed_unit=ms` +
    `&timezone=auto&past_days=1&forecast_days=2`

  const response = await fetch(url)
  const data = (await response.json()) as DailyWeatherResponse

  if (!data.daily || data.daily.time.length < 3) {
    throw new Error('3日分の天気データを取得できませんでした')
  }

  const labels: DailyForecast['label'][] = ['昨日', '今日', '明日']

  return labels.map((label, index) => ({
    label,
    date: data.daily.time[index],
    weatherCode: data.daily.weather_code[index],
    minTemp: data.daily.temperature_2m_min[index],
    maxTemp: data.daily.temperature_2m_max[index],
    precipitationProbability: data.daily.precipitation_probability_max[index],
    humidity: data.daily.relative_humidity_2m_mean[index],
    windSpeed: data.daily.wind_speed_10m_mean[index],
  }))
}

// 天気コードから天気マークと説明を取得する関数
function getWeatherInfo(code: number): { icon: string; description: string } {
  const weatherInfo: Record<number, { icon: string; description: string }> = {
    0: { icon: '☀️', description: '晴れ' },
    1: { icon: '🌤️', description: 'ほぼ晴れ' },
    2: { icon: '⛅', description: '一部曇り' },
    3: { icon: '☁️', description: '曇り' },
    45: { icon: '🌫️', description: '霧' },
    48: { icon: '🌫️', description: '霧氷' },
    51: { icon: '🌦️', description: '弱い霧雨' },
    53: { icon: '🌦️', description: '霧雨' },
    55: { icon: '🌧️', description: '強い霧雨' },
    61: { icon: '🌧️', description: '小雨' },
    63: { icon: '🌧️', description: '雨' },
    65: { icon: '⛈️', description: '強い雨' },
    71: { icon: '❄️', description: '小雪' },
    73: { icon: '❄️', description: '雪' },
    75: { icon: '❄️', description: '強い雪' },
    80: { icon: '🌦️', description: 'にわか雨' },
    81: { icon: '🌧️', description: '強いにわか雨' },
    82: { icon: '⛈️', description: '激しいにわか雨' },
    85: { icon: '🌨️', description: 'にわか雪' },
    86: { icon: '❄️', description: '強いにわか雪' },
    95: { icon: '⛈️', description: '雷雨' },
  }

  return weatherInfo[code] || { icon: '—', description: '不明' }
}

// UIを更新する関数
function updateUI(location: Location, forecasts: DailyForecast[]): void {
  const locationInfoEl = document.querySelector('.location-info')!
  document.getElementById('cityName')!.textContent = `${location.name}, ${location.country}`
  document.getElementById('coordinates')!.textContent =
    `${location.latitude.toFixed(2)}°, ${location.longitude.toFixed(2)}°`

  const dailyForecastEl = document.getElementById('dailyForecast')!
  dailyForecastEl.textContent = ''

  forecasts.forEach((forecast) => {
    const weather = getWeatherInfo(forecast.weatherCode)
    const item = document.createElement('article')
    item.className = `forecast-day ${forecast.label === '今日' ? 'is-today' : ''}`

    item.innerHTML = `
      <div class="forecast-heading">
        <span class="day-label">${forecast.label}</span>
        <span class="forecast-date">${formatDate(forecast.date)}</span>
      </div>
      <div class="weather-icon" aria-label="${weather.description}">${weather.icon}</div>
      <div class="temp-range">
        <span>${Math.round(forecast.minTemp)}°</span>
        <span class="temp-separator">/</span>
        <span>${Math.round(forecast.maxTemp)}°</span>
      </div>
      <div class="forecast-metrics">
        <span>降水 ${Math.round(forecast.precipitationProbability)}%</span>
        <span>湿度 ${Math.round(forecast.humidity)}%</span>
        <span>風 ${forecast.windSpeed.toFixed(1)}m/s</span>
      </div>
    `

    dailyForecastEl.appendChild(item)
  })
  
  // エラーメッセージをクリア
  const errorEl = document.getElementById('errorMessage')!
  errorEl.textContent = ''
  errorEl.classList.remove('show')

  locationInfoEl.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  })
}

// 日付を短く表示する関数
function formatDate(dateText: string): string {
  const date = new Date(`${dateText}T00:00:00`)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

// エラーメッセージを表示する関数
function showError(message: string): void {
  const errorEl = document.getElementById('errorMessage')!
  errorEl.textContent = message
  errorEl.classList.add('show')
}

// 検索処理を実行する関数
async function handleSearch(cityName: string): Promise<void> {
  try {
    console.log(`${cityName} を検索中...`)
    
    // 都市情報を取得
    const location = await getCoordinates(cityName)
    console.log(`見つかった: ${location.name}`)
    
    // 天気データを取得
    const weather = await getWeather(location.latitude, location.longitude)
    console.log('天気データを取得しました')
    
    // UIを更新
    updateUI(location, weather)
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : '不明なエラーが発生しました'
    console.error('エラー:', errorMessage)
    showError(errorMessage)
  }
}

// DOMが読み込まれた後に実行
document.addEventListener('DOMContentLoaded', () => {
  const searchBtn = document.getElementById('searchBtn')
  const cityInput = document.getElementById('cityInput') as HTMLInputElement
  
  // 検索ボタンのクリックイベント
  searchBtn?.addEventListener('click', () => {
    const cityName = cityInput.value.trim()
    if (cityName) {
      handleSearch(cityName)
    } else {
      showError('都市名を入力してください')
    }
  })
  
  // Enterキーでの検索
  cityInput?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const cityName = cityInput.value.trim()
      if (cityName) {
        handleSearch(cityName)
      }
    }
  })
  
  console.log('天気アプリが準備完了しました')
})
