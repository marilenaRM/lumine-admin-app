<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Weather\WeatherCondition;
use App\Weather\WeatherForecast;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Action\ShowAction;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use Sensiolabs\LumineAdminBundle\DataProvider\GenericDataQuery;
use Sensiolabs\LumineAdminBundle\Field\DateField;
use Sensiolabs\LumineAdminBundle\Field\EnumField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\NumberField;
use Sensiolabs\LumineAdminBundle\Field\TextField;
use Sensiolabs\LumineAdminBundle\Filter\FilterCollection;
use Sensiolabs\LumineAdminBundle\Filter\SelectFilter;
use Sensiolabs\LumineAdminBundle\Filter\TextFilter;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;

/**
 * Admin resource for WeatherForecast DTOs.
 *
 * Demonstrates a custom DataProvider without Doctrine ORM — data is served
 * entirely in-memory by WeatherDataProvider.
 *
 * @see \App\Weather\WeatherDataProvider
 */
#[AsAdminResource(label: 'Weather Forecasts', icon: 'tabler:cloud-sun', order: 90, slug: 'weatherforecast')]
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
                ->setLabel('City')
                ->setSortable()
                ->setSearchable(),
            TextField::make('country')
                ->setLabel('Country')
                ->setSortable()
                ->setSearchable(),
            DateField::make('date')
                ->setLabel('Date')
                ->setSortable(),
            NumberField::make('minTemp')
                ->setLabel('Min °C')
                ->setSortable(),
            NumberField::make('maxTemp')
                ->setLabel('Max °C')
                ->setSortable(),
            EnumField::forEnum('condition', WeatherCondition::class)
                ->setLabel('Condition')
                ->setSortable(),
            NumberField::make('humidity')
                ->setLabel('Humidity %')
                ->setSortable(),
            NumberField::make('windSpeed')
                ->setLabel('Wind km/h')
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
                ->setLabel('Condition')
                ->options(WeatherCondition::class),
            TextFilter::make('city')
                ->setLabel('City'),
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
