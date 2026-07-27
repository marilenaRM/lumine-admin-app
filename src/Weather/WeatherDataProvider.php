<?php

declare(strict_types=1);

namespace App\Weather;

use Psr\Log\LoggerInterface;
use Sensiolabs\LumineAdminBundle\Attribute\AsDataProvider;
use Sensiolabs\LumineAdminBundle\DataProvider\DataProviderInterface;
use Sensiolabs\LumineAdminBundle\DataProvider\DataQueryInterface;
use Sensiolabs\LumineAdminBundle\DataProvider\GenericDataQuery;
use Sensiolabs\LumineAdminBundle\DataProvider\InMemoryCriteriaEvaluator;
use Sensiolabs\LumineAdminBundle\DataProvider\ResourceMetadataInterface;

/**
 * In-memory DataProvider serving only WeatherForecast DTOs.
 *
 * Declared per-resource via #[AsDataProvider(WeatherForecast::class)] and
 * routed to by the bundle's DataProviderRegistry; every other resource class
 * never reaches this provider — it flows to the registry's fallback,
 * DoctrineOrmDataProvider. Serves WeatherForecast in memory by evaluating a
 * neutral GenericDataQuery via InMemoryCriteriaEvaluator.
 */
#[AsDataProvider(WeatherForecast::class)]
final class WeatherDataProvider implements DataProviderInterface
{
    /**
     * Number of forecast days generated per city (BKL-263).
     */
    public const FORECAST_HORIZON_DAYS = 7;

    /** @var list<WeatherForecast>|null */
    private ?array $forecasts = null;

    public function __construct(
        private readonly ?OpenMeteoForecastSource $source = null,
        private readonly ?LoggerInterface $logger = null,
    ) {}

    public function countWeatherForecasts(): int
    {
        return count($this->forecasts());
    }

    /**
     * Returns the full in-memory forecast horizon, unfiltered and unsorted.
     *
     * Used by dashboard widgets (BKL-263) that aggregate across every forecast —
     * e.g. average temperature per day, wettest/windiest city — rather than the
     * paginated/filtered slice served by findCollection().
     *
     * @return list<WeatherForecast>
     */
    public function getForecasts(): array
    {
        return $this->forecasts();
    }

    /** @inheritDoc */
    public function findCollection(DataQueryInterface $query): iterable
    {
        if (!$query instanceof GenericDataQuery || $query->getResourceClass() !== WeatherForecast::class) {
            throw new \InvalidArgumentException(sprintf('%s only handles GenericDataQuery for %s, got %s for "%s".', self::class, WeatherForecast::class, $query::class, $query->getResourceClass()));
        }

        $filtered = $this->filterAndSort($query);
        $offset = ($query->getPage() - 1) * $query->getItemsPerPage();

        return array_slice($filtered, $offset, $query->getItemsPerPage());
    }

    /** @inheritDoc */
    public function countCollection(DataQueryInterface $query): int
    {
        if (!$query instanceof GenericDataQuery || $query->getResourceClass() !== WeatherForecast::class) {
            throw new \InvalidArgumentException(sprintf('%s only handles GenericDataQuery for %s, got %s for "%s".', self::class, WeatherForecast::class, $query::class, $query->getResourceClass()));
        }

        return count(array_filter(
            $this->forecasts(),
            static fn (WeatherForecast $forecast): bool => InMemoryCriteriaEvaluator::matches($query, $forecast),
        ));
    }

    /** @inheritDoc */
    public function findOne(string $resourceClass, mixed $id): ?object
    {
        if ($resourceClass !== WeatherForecast::class) {
            throw new \InvalidArgumentException(sprintf('%s only handles %s, got "%s".', self::class, WeatherForecast::class, $resourceClass));
        }

        $intId = (int) $id;
        foreach ($this->forecasts() as $forecast) {
            if ($forecast->id === $intId) {
                return $forecast;
            }
        }

        return null;
    }

    /** @inheritDoc */
    public function persist(object $record): void
    {
        if (!$record instanceof WeatherForecast) {
            throw new \InvalidArgumentException(sprintf('%s only handles %s, got %s.', self::class, WeatherForecast::class, $record::class));
        }

        $loaded = $this->forecasts();
        $loaded[] = $record;
        $this->forecasts = $loaded;
    }

    /** @inheritDoc */
    public function remove(object $record): void
    {
        if (!$record instanceof WeatherForecast) {
            throw new \InvalidArgumentException(sprintf('%s only handles %s, got %s.', self::class, WeatherForecast::class, $record::class));
        }

        $this->forecasts = array_values(
            array_filter($this->forecasts(), static fn (WeatherForecast $f): bool => $f->id !== $record->id)
        );
    }

    /** @inheritDoc */
    public function flush(): void
    {
        // The in-memory store is synchronous: persist()/remove() apply immediately, so there is nothing to flush.
    }

    /** @inheritDoc */
    public function getResourceMetadata(string $resourceClass): ResourceMetadataInterface
    {
        if ($resourceClass !== WeatherForecast::class) {
            throw new \InvalidArgumentException(sprintf('%s only handles %s, got "%s".', self::class, WeatherForecast::class, $resourceClass));
        }

        return new class () implements ResourceMetadataInterface {
            public function getFieldNames(): array
            {
                return ['id', 'city', 'country', 'date', 'minTemp', 'maxTemp', 'condition', 'humidity', 'windSpeed'];
            }

            public function getIdentifierFieldNames(): array
            {
                return ['id'];
            }

            public function getAssociationTargetClass(string $field): string
            {
                throw new \InvalidArgumentException(\sprintf('Field "%s" is not a mapped association.', $field));
            }

            public function isAssociation(string $field): bool
            {
                return false;
            }

            public function isNullable(string $field): bool
            {
                return false;
            }

            public function isTextSearchable(string $field): bool
            {
                // Only city/country are plain text; id/humidity are int, minTemp/
                // maxTemp/windSpeed are float, date is a DateTimeImmutable, and
                // condition is a backed enum — none are LIKE/Contains-searchable.
                return \in_array($field, ['city', 'country'], true);
            }
        };
    }

    /**
     * Filters the forecasts against the query's criteria expressions, then
     * applies its recorded sorts as a stable multi-key sort.
     *
     * @return list<WeatherForecast>
     */
    private function filterAndSort(GenericDataQuery $query): array
    {
        $filtered = array_values(array_filter(
            $this->forecasts(),
            static fn (WeatherForecast $forecast): bool => InMemoryCriteriaEvaluator::matches($query, $forecast),
        ));

        /** @var list<WeatherForecast> */
        return InMemoryCriteriaEvaluator::sort($query, $filtered);
    }

    /**
     * Lazily loads and memoizes the forecast dataset.
     *
     * Falls back to the deterministic generator when no live source is wired
     * (base/test config), or when the live fetch fails for any reason.
     *
     * @return list<WeatherForecast>
     */
    private function forecasts(): array
    {
        if ($this->forecasts !== null) {
            return $this->forecasts;
        }

        if ($this->source === null) {
            $this->forecasts = self::buildInitialForecasts();

            return $this->forecasts;
        }

        try {
            $this->forecasts = $this->source->fetchForecasts();
        } catch (\Throwable $e) {
            $this->logger?->warning('Open-Meteo fetch failed, falling back to deterministic forecasts.', ['exception' => $e]);
            $this->forecasts = self::buildInitialForecasts();
        }

        return $this->forecasts;
    }

    /**
     * Builds a 7-day forecast horizon for each of 10 cities (70 entries total).
     *
     * Each city has a plausible seasonal base temperature (Mediterranean cities run
     * warmer than Nordic ones); a deterministic day-by-day oscillation is layered on
     * top so the horizon looks like a real multi-day forecast rather than a flat
     * line. Humidity, wind speed, and condition are all derived from that same
     * oscillation so they stay internally consistent (e.g. a cold, wet day gets
     * higher humidity/wind and a Rainy/Stormy/Snowy condition, a warm, dry day gets
     * lower humidity/wind and Sunny/Cloudy). No randomness is used, so the fixture
     * set is fully deterministic across requests and test runs.
     *
     * @return list<WeatherForecast>
     */
    private static function buildInitialForecasts(): array
    {
        $today = new \DateTimeImmutable('today');

        // city, country, seasonal base max temperature (°C), diurnal range (°C)
        $cities = [
            ['Paris', 'France', 18.0, 8.0],
            ['London', 'United Kingdom', 15.0, 6.0],
            ['Madrid', 'Spain', 27.0, 12.0],
            ['Berlin', 'Germany', 16.0, 8.0],
            ['Rome', 'Italy', 25.0, 10.0],
            ['Amsterdam', 'Netherlands', 14.0, 6.0],
            ['Brussels', 'Belgium', 15.0, 7.0],
            ['Stockholm', 'Sweden', 4.0, 7.0],
            ['Lisbon', 'Portugal', 23.0, 9.0],
            ['Athens', 'Greece', 29.0, 11.0],
        ];

        $forecasts = [];
        $id = 1;

        foreach ($cities as $cityIndex => [$city, $country, $baseMaxTemp, $diurnalRange]) {
            // Per-city phase offset so the 10 horizons don't oscillate in lockstep.
            $phase = $cityIndex * 0.9;

            for ($day = 0; $day < self::FORECAST_HORIZON_DAYS; ++$day) {
                $date = $today->modify(sprintf('+%d days', $day));

                // Deterministic oscillation in [-1, 1]: a slow wave across the full
                // horizon plus a faster one, so consecutive days vary realistically
                // instead of following a single flat sine.
                $oscillation = 0.7 * cos(($day / self::FORECAST_HORIZON_DAYS) * 2 * M_PI + $phase)
                    + 0.3 * sin(($day / 3.5) * M_PI + $phase);
                $oscillation = max(-1.0, min(1.0, $oscillation));

                $maxTemp = round($baseMaxTemp + $oscillation * 5.0, 1);
                $minTemp = round($maxTemp - $diurnalRange, 1);

                // Colder/wetter days trend toward Snowy/Stormy/Rainy, warmer/drier
                // days trend toward Sunny/Cloudy — condition follows the same signal
                // used for temperature so the fixture stays internally coherent.
                $condition = match (true) {
                    $maxTemp <= 2.0 => WeatherCondition::Snowy,
                    $oscillation <= -0.55 => WeatherCondition::Stormy,
                    $oscillation <= -0.15 => WeatherCondition::Rainy,
                    $oscillation <= 0.35 => WeatherCondition::Cloudy,
                    default => WeatherCondition::Sunny,
                };

                // Humidity and wind rise as the oscillation drops (wetter/stormier days).
                $humidity = (int) round(70 - $oscillation * 25);
                $windSpeed = round(13.0 - $oscillation * 8.0, 1);

                $forecasts[] = new WeatherForecast(
                    id: $id++,
                    city: $city,
                    country: $country,
                    date: $date,
                    minTemp: $minTemp,
                    maxTemp: $maxTemp,
                    condition: $condition,
                    humidity: $humidity,
                    windSpeed: $windSpeed,
                );
            }
        }

        return $forecasts;
    }
}
