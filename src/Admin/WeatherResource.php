<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Weather\WeatherCondition;
use App\Weather\WeatherForecast;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\ShowAction;
use LumineAdmin\Attribute\AsAdminResource;
use LumineAdmin\DataProvider\GenericDataQuery;
use LumineAdmin\Field\DateField;
use LumineAdmin\Field\EnumField;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\NumberField;
use LumineAdmin\Field\TextField;
use LumineAdmin\Filter\FilterCollection;
use LumineAdmin\Filter\SelectFilter;
use LumineAdmin\Filter\TextFilter;
use LumineAdmin\Resource\AbstractResource;

/**
 * Admin resource for WeatherForecast DTOs.
 *
 * Demonstrates a custom DataProvider without Doctrine ORM — data is served
 * entirely in-memory by WeatherDataProvider.
 *
 * @see \App\Weather\WeatherDataProvider
 */
#[AsAdminResource(label: 'resource.weather.label', icon: 'tabler:cloud-sun', order: 90, slug: 'weatherforecast')]
final class WeatherResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return WeatherForecast::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::CustomDataProvider,
            ShowcaseFeature::Filters,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('city')
                ->setLabel('weather.field.city')
                ->setSortable()
                ->setSearchable(),
            TextField::make('country')
                ->setLabel('weather.field.country')
                ->setSortable()
                ->setSearchable(),
            DateField::make('date')
                ->setLabel('weather.field.date')
                ->setSortable(),
            NumberField::make('minTemp')
                ->setLabel('weather.field.min_temp')
                ->setSortable(),
            NumberField::make('maxTemp')
                ->setLabel('weather.field.max_temp')
                ->setSortable(),
            EnumField::forEnum('condition', WeatherCondition::class)
                ->setLabel('weather.field.condition')
                ->setSortable(),
            NumberField::make('humidity')
                ->setLabel('weather.field.humidity')
                ->setSortable(),
            NumberField::make('windSpeed')
                ->setLabel('weather.field.wind_speed')
                ->setSortable(),
        ]);
    }

    /**
     * Read-only: a forecast feed is observed, not authored.
     *
     * WeatherForecast is an immutable DTO (promoted readonly properties). The
     * create/edit screens rendered, but PropertyAccess cannot write back on
     * submit, so posting either form died with a NoSuchPropertyException on the
     * first mapped property ("minTemp") — a 500, not a validation error.
     *
     * Delete had no writeback either: WeatherDataProvider keeps its dataset in a
     * private per-request property and documents flush() as a no-op, so remove()
     * mutates an array that dies with the request and the row returns on the
     * next page load.
     *
     * Exposing only ShowAction keeps the demo honest about what an in-memory,
     * upstream-fed provider can actually offer.
     */
    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            ShowAction::make(),
        ]);
    }

    public function configureFilters(): FilterCollection
    {
        return FilterCollection::make([
            SelectFilter::make('condition')
                ->setLabel('weather.filter.condition')
                ->options(WeatherCondition::class),
            TextFilter::make('city')
                ->setLabel('weather.filter.city'),
        ]);
    }

    /**
     * Counts all forecasts through the data provider (no Doctrine metadata needed).
     *
     * Routes a neutral GenericDataQuery so it works whichever DataProviderInterface
     * is injected — in particular the DataProviderRegistry, which forwards
     * WeatherForecast to the in-memory WeatherDataProvider.
     */
    public function countDataCollection(): int
    {
        return $this->dataProvider?->countCollection(new GenericDataQuery(WeatherForecast::class)) ?? 0;
    }

    public function getEntityIdentifier(object $entity): string|int
    {
        if (!$entity instanceof WeatherForecast) {
            throw new \InvalidArgumentException(sprintf('Expected %s, got %s.', WeatherForecast::class, $entity::class));
        }

        return $entity->getId();
    }
}
