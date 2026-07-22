<?php

declare(strict_types=1);

namespace App\Admin;

use App\Weather\WeatherDataProvider;
use Sensiolabs\LumineAdminBundle\Dashboard\Widget\ChartWidgetInterface;

/**
 * Bar chart of the average max temperature per monitored city (BKL-263).
 *
 * Registered as a class-string in WeatherDashboard::configureWidgets() and resolved
 * from the container with WeatherDataProvider autowired (BKL-222 service-injection
 * pattern). See WeatherTrendChart's docblock for why this implements
 * ChartWidgetInterface directly instead of using the bundle's built-in BarChart.
 */
final class WeatherCityTempChart implements ChartWidgetInterface
{
    public function __construct(private readonly WeatherDataProvider $weatherDataProvider) {}

    public function getType(): string
    {
        return 'bar_chart';
    }

    public function getLabel(): string
    {
        return 'dashboard.chart.weather_temperature_by_city';
    }

    public function getTemplate(): string
    {
        return '@LumineAdmin/components/widgets/bar_chart.html.twig';
    }

    /** @inheritDoc */
    public function getLabels(): array
    {
        return array_keys($this->averageMaxTempByCity());
    }

    /** @inheritDoc */
    public function getValues(): array
    {
        return array_values($this->averageMaxTempByCity());
    }

    /** @inheritDoc */
    public function getColors(): array
    {
        return ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899', '#14b8a6', '#a855f7'];
    }

    /**
     * Average max temperature (°C) across the forecast horizon, keyed by city,
     * ordered by first appearance in the fixture set.
     *
     * @return array<string, float>
     */
    private function averageMaxTempByCity(): array
    {
        $sums = [];
        $counts = [];

        foreach ($this->weatherDataProvider->getForecasts() as $forecast) {
            $sums[$forecast->city] = ($sums[$forecast->city] ?? 0.0) + $forecast->maxTemp;
            $counts[$forecast->city] = ($counts[$forecast->city] ?? 0) + 1;
        }

        $averages = [];
        foreach ($sums as $city => $sum) {
            $averages[$city] = round($sum / $counts[$city], 1);
        }

        return $averages;
    }
}
