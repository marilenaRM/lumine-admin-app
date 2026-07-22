<?php

declare(strict_types=1);

namespace App\Admin;

use App\Weather\WeatherDataProvider;
use Sensiolabs\LumineAdminBundle\Dashboard\Widget\ChartWidgetInterface;

/**
 * Line chart of the average daily max temperature across every monitored city (BKL-263).
 *
 * Registered as a class-string in WeatherDashboard::configureWidgets() and resolved
 * from the container with WeatherDataProvider autowired, following the
 * service-injection pattern demonstrated by ServiceAwareWidget (BKL-222).
 *
 * Structural note: the bundle's built-in LineChart/BarChart/PieChart widgets only
 * resolve their withData() closure with a Doctrine EntityManagerInterface
 * (AbstractChartWidget::resolve()), so they cannot read the in-memory
 * WeatherDataProvider. AbstractChartWidget is also @internal with a final
 * constructor and cannot be extended from application code. This widget instead
 * implements ChartWidgetInterface directly and reuses the bundle's line_chart
 * template, so it renders identically to a built-in LineChart with zero changes
 * to src/. A per-resource DataProvider registry (tracked in WeatherDataProvider's
 * class docblock, see BKL-230) would let a future iteration pass WeatherForecast
 * data straight through the built-in chart's closure instead.
 */
final class WeatherTrendChart implements ChartWidgetInterface
{
    public function __construct(private readonly WeatherDataProvider $weatherDataProvider) {}

    public function getType(): string
    {
        return 'line_chart';
    }

    public function getLabel(): string
    {
        return 'dashboard.chart.weather_temperature_trend';
    }

    public function getTemplate(): string
    {
        return '@LumineAdmin/components/widgets/line_chart.html.twig';
    }

    /** @inheritDoc */
    public function getLabels(): array
    {
        return array_keys($this->averageMaxTempByDay());
    }

    /** @inheritDoc */
    public function getValues(): array
    {
        return array_values($this->averageMaxTempByDay());
    }

    /** @inheritDoc */
    public function getColors(): array
    {
        return ['#f59e0b'];
    }

    /**
     * Average max temperature (°C) across all cities, keyed by forecast date
     * ("d M" format, e.g. "08 Jul"), ordered chronologically.
     *
     * @return array<string, float>
     */
    private function averageMaxTempByDay(): array
    {
        $sums = [];
        $counts = [];

        foreach ($this->weatherDataProvider->getForecasts() as $forecast) {
            $key = $forecast->date->format('d M');
            $sums[$key] = ($sums[$key] ?? 0.0) + $forecast->maxTemp;
            $counts[$key] = ($counts[$key] ?? 0) + 1;
        }

        $averages = [];
        foreach ($sums as $key => $sum) {
            $averages[$key] = round($sum / $counts[$key], 1);
        }

        return $averages;
    }
}
