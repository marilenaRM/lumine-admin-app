<?php

declare(strict_types=1);

namespace App\Admin;

use App\Weather\WeatherCondition;
use App\Weather\WeatherDataProvider;
use Sensiolabs\LumineAdminBundle\Dashboard\Widget\ChartWidgetInterface;

/**
 * Pie chart of the forecast condition distribution across the whole horizon (BKL-263).
 *
 * Registered as a class-string in WeatherDashboard::configureWidgets() and resolved
 * from the container with WeatherDataProvider autowired (BKL-222 service-injection
 * pattern). See WeatherTrendChart's docblock for why this implements
 * ChartWidgetInterface directly instead of using the bundle's built-in PieChart.
 */
final class WeatherConditionChart implements ChartWidgetInterface
{
    private const COLOR_BY_CONDITION = [
        'Sunny' => '#f59e0b',
        'Cloudy' => '#94a3b8',
        'Rainy' => '#3b82f6',
        'Stormy' => '#6366f1',
        'Snowy' => '#06b6d4',
    ];

    public function __construct(private readonly WeatherDataProvider $weatherDataProvider) {}

    public function getType(): string
    {
        return 'pie_chart';
    }

    public function getLabel(): string
    {
        return 'dashboard.chart.weather_conditions';
    }

    public function getTemplate(): string
    {
        return '@LumineAdmin/components/widgets/pie_chart.html.twig';
    }

    /** @inheritDoc */
    public function getLabels(): array
    {
        return array_keys($this->countByCondition());
    }

    /** @inheritDoc */
    public function getValues(): array
    {
        return array_values($this->countByCondition());
    }

    /** @inheritDoc */
    public function getColors(): array
    {
        $colors = [];
        foreach (array_keys($this->countByCondition()) as $conditionLabel) {
            $colors[] = self::COLOR_BY_CONDITION[$conditionLabel] ?? '#94a3b8';
        }

        return $colors;
    }

    /**
     * Number of forecasts per condition, keyed by WeatherCondition value, ordered
     * by enum declaration order and excluding conditions absent from the horizon.
     *
     * @return array<string, int>
     */
    private function countByCondition(): array
    {
        $counts = [];
        foreach (WeatherCondition::cases() as $condition) {
            $counts[$condition->value] = 0;
        }

        foreach ($this->weatherDataProvider->getForecasts() as $forecast) {
            ++$counts[$forecast->condition->value];
        }

        return array_filter($counts, static fn (int $count): bool => $count > 0);
    }
}
