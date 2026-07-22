<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Weather\WeatherDataProvider;
use Sensiolabs\LumineAdminBundle\Attribute\AsDashboard;
use Sensiolabs\LumineAdminBundle\Dashboard\AbstractDashboard;
use Sensiolabs\LumineAdminBundle\Dashboard\Widget\StatsCard;
use Sensiolabs\LumineAdminBundle\Navigation\NavigationDashboard;
use Sensiolabs\LumineAdminBundle\Navigation\NavigationGroup;
use Sensiolabs\LumineAdminBundle\Navigation\NavigationSeparator;

#[AsDashboard(slug: 'weather', label: 'Weather', requiredRole: 'ROLE_ADMIN')]
final class WeatherDashboard extends AbstractDashboard
{
    public function __construct(private readonly WeatherDataProvider $weatherDataProvider) {}

    public function getSubtitle(): string
    {
        return 'dashboard_page.weather.subtitle';
    }

    public function configureWidgets(): array
    {
        return [
            StatsCard::make('Cities monitored')
                ->withIcon('squares-2x2')
                ->withValue($this->countMonitoredCities()),
            StatsCard::make('dashboard.widget.weather_forecast_days')
                ->withIcon('clock')
                ->withValue(WeatherDataProvider::FORECAST_HORIZON_DAYS),

            // Class-strings: resolved from the container with WeatherDataProvider
            // autowired (BKL-222 service-injection pattern for widgets).
            WeatherTrendChart::class,
            WeatherCityTempChart::class,
            WeatherConditionChart::class,
            WeatherStatsWidget::class,
        ];
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::StatsCards,
            ShowcaseFeature::DashboardCharts,
            ShowcaseFeature::RequireRole,
        );
    }

    private function countMonitoredCities(): int
    {
        $cities = [];
        foreach ($this->weatherDataProvider->getForecasts() as $forecast) {
            $cities[$forecast->city] = true;
        }

        return count($cities);
    }

    public function configureNavigation(): array
    {
        return [
            NavigationGroup::make('Forecasts')
                ->setIcon('squares-2x2')
                ->add(WeatherResource::class),
            NavigationSeparator::make(),
            NavigationDashboard::make(AppDashboard::class, label: 'nav.link.ecommerce_dashboard'),
        ];
    }
}
