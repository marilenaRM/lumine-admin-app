<?php

declare(strict_types=1);

namespace App\Weather;

use Symfony\Contracts\Cache\CacheInterface;
use Symfony\Contracts\Cache\ItemInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

/**
 * Fetches live forecasts from the Open-Meteo API and maps them to WeatherForecast DTOs.
 *
 * The whole fetch+map is wrapped in a cache entry (1h TTL) so repeated calls within the
 * TTL never hit the network. Any malformed response propagates as a Throwable so the
 * caller (WeatherDataProvider) can fall back to the deterministic generator.
 */
final class OpenMeteoForecastSource
{
    /**
     * city, country, latitude, longitude — same order as WeatherDataProvider::buildInitialForecasts().
     */
    private const array CITIES = [
        ['Paris', 'France', 48.8566, 2.3522],
        ['London', 'United Kingdom', 51.5074, -0.1278],
        ['Madrid', 'Spain', 40.4168, -3.7038],
        ['Berlin', 'Germany', 52.5200, 13.4050],
        ['Rome', 'Italy', 41.9028, 12.4964],
        ['Amsterdam', 'Netherlands', 52.3676, 4.9041],
        ['Brussels', 'Belgium', 50.8503, 4.3517],
        ['Stockholm', 'Sweden', 59.3293, 18.0686],
        ['Lisbon', 'Portugal', 38.7223, -9.1393],
        ['Athens', 'Greece', 37.9838, 23.7275],
    ];

    public function __construct(
        private readonly HttpClientInterface $client,
        private readonly CacheInterface $cache,
    ) {}

    /**
     * @return list<WeatherForecast>
     */
    public function fetchForecasts(): array
    {
        /** @var list<WeatherForecast> */
        return $this->cache->get('weather.open_meteo.forecasts', function (ItemInterface $item): array {
            $item->expiresAfter(3600);

            return $this->fetchAndMap();
        });
    }

    /**
     * @return list<WeatherForecast>
     */
    private function fetchAndMap(): array
    {
        $response = $this->client->request('GET', 'v1/forecast', [
            'query' => [
                'latitude' => implode(',', array_column(self::CITIES, 2)),
                'longitude' => implode(',', array_column(self::CITIES, 3)),
                'daily' => 'temperature_2m_max,temperature_2m_min,weather_code,wind_speed_10m_max,relative_humidity_2m_mean',
                'forecast_days' => WeatherDataProvider::FORECAST_HORIZON_DAYS,
                'timezone' => 'UTC',
            ],
        ]);

        $payload = $response->toArray();

        if (!\is_array($payload) || \count($payload) !== \count(self::CITIES)) {
            throw new \RuntimeException('Unexpected Open-Meteo response shape: location count mismatch.');
        }

        $forecasts = [];
        $id = 1;

        foreach (self::CITIES as $cityIndex => [$city, $country]) {
            $daily = $payload[$cityIndex]['daily'] ?? null;

            if (!\is_array($daily)) {
                throw new \RuntimeException(\sprintf('Unexpected Open-Meteo response shape: missing "daily" block for "%s".', $city));
            }

            $times = $daily['time'] ?? null;
            $maxTemps = $daily['temperature_2m_max'] ?? null;
            $minTemps = $daily['temperature_2m_min'] ?? null;
            $weatherCodes = $daily['weather_code'] ?? null;
            $windSpeeds = $daily['wind_speed_10m_max'] ?? null;
            $humidities = $daily['relative_humidity_2m_mean'] ?? null;

            if (!\is_array($times) || !\is_array($maxTemps) || !\is_array($minTemps)
                || !\is_array($weatherCodes) || !\is_array($windSpeeds) || !\is_array($humidities)
            ) {
                throw new \RuntimeException(\sprintf('Unexpected Open-Meteo response shape: incomplete "daily" arrays for "%s".', $city));
            }

            for ($day = 0; $day < WeatherDataProvider::FORECAST_HORIZON_DAYS; ++$day) {
                if (!isset($times[$day], $maxTemps[$day], $minTemps[$day], $weatherCodes[$day], $windSpeeds[$day], $humidities[$day])) {
                    throw new \RuntimeException(\sprintf('Unexpected Open-Meteo response shape: missing day %d for "%s".', $day, $city));
                }

                $forecasts[] = new WeatherForecast(
                    id: $id++,
                    city: $city,
                    country: $country,
                    date: new \DateTimeImmutable((string) $times[$day]),
                    minTemp: round((float) $minTemps[$day], 1),
                    maxTemp: round((float) $maxTemps[$day], 1),
                    condition: self::conditionFromWmo((int) $weatherCodes[$day]),
                    humidity: (int) round((float) $humidities[$day]),
                    windSpeed: round((float) $windSpeeds[$day], 1),
                );
            }
        }

        return $forecasts;
    }

    private static function conditionFromWmo(int $code): WeatherCondition
    {
        return match ($code) {
            0, 1 => WeatherCondition::Sunny,
            2, 3, 45, 48 => WeatherCondition::Cloudy,
            51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82 => WeatherCondition::Rainy,
            71, 73, 75, 77, 85, 86 => WeatherCondition::Snowy,
            95, 96, 99 => WeatherCondition::Stormy,
            default => WeatherCondition::Cloudy,
        };
    }
}
