import './style.css'

// 都市情報の型定義
interface Location {
  name: string
  latitude: number
  longitude: number
  country: string
}

// 天気データの型定義
interface WeatherData {
  temperature_2m: number
  weather_code: number
  apparent_temperature: number
  relative_humidity_2m: number
  surface_pressure: number
  wind_speed_10m: number
}

// 都市名から座標を取得する関数
async function getCoordinates(cityName: string): Promise<Location> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${cityName}&count=1&language=ja`
  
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
): Promise<WeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,apparent_temperature,relative_humidity_2m,surface_pressure,wind_speed_10m&temperature_unit=celsius`

  console.log('APIへのリクエストURL:', url)  // ← これを追加  

  const response = await fetch(url)
  const data = await response.json()
  
  return data.current
}

// 天気コードから説明を取得する関数
function getWeatherDescription(code: number): string {
  const descriptions: Record<number, string> = {
    0: '晴れ ☀️',
    1: 'ほぼ晴れ 🌤️',
    2: '曇り ☁️',
    3: '曇り ☁️',
    45: '霧 🌫️',
    48: '霧 🌫️',
    51: 'しぐれ 🌦️',
    53: 'しぐれ 🌦️',
    55: 'しぐれ 🌦️',
    61: '小雨 🌧️',
    63: '雨 🌧️',
    65: '強い雨 ⛈️',
    71: '雪 ❄️',
    73: '雪 ❄️',
    75: '強い雪 ❄️',
    80: 'しぐれ 🌦️',
    81: '雨 🌧️',
    82: '強い雨 ⛈️',
    85: '雪 ❄️',
    86: '強い雪 ❄️',
    95: '雷雨 ⛈️',
  }
  return descriptions[code] || '不明'
}

// UIを更新する関数
function updateUI(location: Location, weather: WeatherData): void {
  document.getElementById('cityName')!.textContent = `${location.name}, ${location.country}`
  document.getElementById('coordinates')!.textContent = 
    `${location.latitude.toFixed(2)}°, ${location.longitude.toFixed(2)}°`
  
  document.getElementById('temperature')!.textContent = 
    Math.round(weather.temperature_2m).toString()
  
  document.getElementById('weatherDesc')!.textContent = 
    getWeatherDescription(weather.weather_code)
  
  document.getElementById('weatherCode')!.textContent = 
    `天気コード: ${weather.weather_code}`
  
  document.getElementById('apparentTemp')!.textContent = 
    `${Math.round(weather.apparent_temperature)}°C`
  
  document.getElementById('humidity')!.textContent = 
    `${weather.relative_humidity_2m}%`
  
  document.getElementById('windSpeed')!.textContent = 
    `${weather.wind_speed_10m.toFixed(1)} m/s`
  
  document.getElementById('pressure')!.textContent = 
    `${Math.round(weather.surface_pressure)} hPa`
  
  // エラーメッセージをクリア
  const errorEl = document.getElementById('errorMessage')!
  errorEl.textContent = ''
  errorEl.classList.remove('show')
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

