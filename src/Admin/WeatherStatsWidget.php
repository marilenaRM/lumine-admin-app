<?php

declare(strict_types=1);

namespace App\Admin;

use App\Weather\WeatherDataProvider;
use App\Weather\WeatherForecast;
use Sensiolabs\LumineAdminBundle\Dashboard\Widget\WidgetInterface;

/**
 * Demo widget that receives WeatherDataProvider via Symfony DI (BKL-263).
 *
 * Registered as a class-string in WeatherDashboard::configureWidgets(), following
 * the same service-injection pattern as ServiceAwareWidget (BKL-222). Unlike the
 * bundle's built-in StatsCard/Chart widgets — whose value callables only receive a
 * Doctrine EntityManagerInterface — this widget is constructor-injected with the
 * in-memory WeatherDataProvider directly, which is the only way to aggregate
 * WeatherForecast DTOs since they are not backed by Doctrine.
 *
 * Renders three aggregate stats (average temperature, wettest city, windiest city)
 * in a single card so the dashboard grid gains one tile instead of three.
 */
final class WeatherStatsWidget implements WidgetInterface
{
    /** @var list<WeatherForecast> */
    private array $forecasts;

    public function __construct(private readonly WeatherDataProvider $weatherDataProvider)
    {
        $this->forecasts = $this->weatherDataProvider->getForecasts();
    }

    public function getType(): string
    {
        return 'weather_stats';
    }

    public function getLabel(): string
    {
        return 'dashboard.widget.weather_stats';
    }

    public function getTemplate(): string
    {
        return 'admin/widgets/weather_stats.html.twig';
    }

    /**
     * Average of (minTemp + maxTemp) / 2 across every forecast in the horizon, in °C.
     */
    public function getAverageTemperature(): float
    {
        if ($this->forecasts === []) {
            return 0.0;
        }

        $sum = 0.0;
        foreach ($this->forecasts as $forecast) {
            $sum += ($forecast->minTemp + $forecast->maxTemp) / 2;
        }

        return round($sum / count($this->forecasts), 1);
    }

    /**
     * City with the highest average humidity across its forecast horizon.
     */
    public function getWettestCity(): string
    {
        return $this->cityWithHighestAverage(static fn (WeatherForecast $f): float => $f->humidity);
    }

    /**
     * City with the highest average wind speed across its forecast horizon.
     */
    public function getWindiestCity(): string
    {
        return $this->cityWithHighestAverage(static fn (WeatherForecast $f): float => $f->windSpeed);
    }

    /**
     * Number of distinct forecast days covered by the horizon (e.g. 7 for a weekly forecast).
     */
    public function getForecastDays(): int
    {
        $days = [];
        foreach ($this->forecasts as $forecast) {
            $days[$forecast->date->format('Y-m-d')] = true;
        }

        return count($days);
    }

    /**
     * @param \Closure(WeatherForecast): float $metric
     */
    private function cityWithHighestAverage(\Closure $metric): string
    {
        if ($this->forecasts === []) {
            return '';
        }

        $sums = [];
        $counts = [];
        foreach ($this->forecasts as $forecast) {
            $sums[$forecast->city] = ($sums[$forecast->city] ?? 0.0) + $metric($forecast);
            $counts[$forecast->city] = ($counts[$forecast->city] ?? 0) + 1;
        }

        $bestCity = '';
        $bestAverage = -INF;
        foreach ($sums as $city => $sum) {
            $average = $sum / $counts[$city];
            if ($average > $bestAverage) {
                $bestAverage = $average;
                $bestCity = $city;
            }
        }

        return $bestCity;
    }
}
