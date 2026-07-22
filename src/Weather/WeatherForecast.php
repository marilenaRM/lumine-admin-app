<?php

declare(strict_types=1);

namespace App\Weather;

/**
 * DTO representing a weather forecast for a city on a given date.
 * Not a Doctrine entity — data is managed by WeatherDataProvider in-memory.
 */
final class WeatherForecast
{
    public function __construct(
        public readonly int $id = 0,
        public readonly string $city = '',
        public readonly string $country = '',
        public readonly \DateTimeImmutable $date = new \DateTimeImmutable('today'),
        public readonly float $minTemp = 0.0,
        public readonly float $maxTemp = 0.0,
        public readonly WeatherCondition $condition = WeatherCondition::Sunny,
        public readonly int $humidity = 50,
        public readonly float $windSpeed = 0.0,
    ) {}

    public function getId(): int
    {
        return $this->id;
    }

    public function __toString(): string
    {
        return $this->city;
    }
}
