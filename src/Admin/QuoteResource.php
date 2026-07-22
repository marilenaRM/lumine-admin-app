<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Quote;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Action\CreateAction;
use Sensiolabs\LumineAdminBundle\Action\DeleteAction;
use Sensiolabs\LumineAdminBundle\Action\EditAction;
use Sensiolabs\LumineAdminBundle\Action\ShowAction;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use Sensiolabs\LumineAdminBundle\Field\ChoiceField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\NumberField;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;

/**
 * Demonstrates the full reactive field API (withVisibleWhen, withDisabledWhen,
 * withRequiredWhen, withComputedFrom) introduced in BKL-105.
 *
 * LiveComponent was evaluated but rejected — it would require a LiveProp for
 * every form field value, conflicting with the existing Symfony Form component
 * flow and adding full page re-render overhead for each keystroke.
 */
#[AsAdminResource(label: 'Quote', slug: 'quote', icon: 'document-text', order: 99)]
final class QuoteResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return Quote::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::ReactiveFields,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            ChoiceField::make('billingType')
                ->setLabel('Billing type')
                ->setChoices(['Salary' => 'salary', 'Hourly' => 'hourly']),

            NumberField::make('monthlySalary')
                ->setLabel('Monthly salary')
                ->withVisibleWhen('billingType', 'eq', 'salary')
                ->withRequiredWhen('billingType', 'eq', 'salary'),

            NumberField::make('dailyRate')
                ->setLabel('Daily rate')
                ->withVisibleWhen('billingType', 'eq', 'hourly')
                ->withRequiredWhen('billingType', 'eq', 'hourly'),

            NumberField::make('daysRequested')
                ->setLabel('Days requested'),

            NumberField::make('taxRate')
                ->setLabel('Tax rate (%)')
                ->withRequiredWhen('billingType', 'eq', 'hourly')
                ->withDisabledWhen('billingType', 'eq', 'salary'),

            NumberField::make('amount')
                ->setLabel('Amount')
                ->withComputedFrom(
                    ['billingType', 'dailyRate', 'monthlySalary', 'daysRequested'],
                    static function (array $v): float {
                        $days = (float) ($v['daysRequested'] ?? 0);
                        return ($v['billingType'] ?? '') === 'hourly'
                            ? (float) ($v['dailyRate'] ?? 0) * $days
                            : (float) ($v['monthlySalary'] ?? 0) / 20 * $days;
                    }
                ),

            NumberField::make('totalAmount')
                ->setLabel('Total amount')
                ->withComputedFrom(
                    ['billingType', 'dailyRate', 'monthlySalary', 'daysRequested', 'taxRate'],
                    static function (array $v): float {
                        $days = (float) ($v['daysRequested'] ?? 0);
                        $tax  = (float) ($v['taxRate'] ?? 20);
                        $amount = ($v['billingType'] ?? '') === 'hourly'
                            ? (float) ($v['dailyRate'] ?? 0) * $days
                            : (float) ($v['monthlySalary'] ?? 0) / 20 * $days;
                        return $amount * (1 + $tax / 100);
                    }
                ),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            CreateAction::make(),
            EditAction::make(),
            DeleteAction::make(),
            ShowAction::make(),
        ]);
    }
}
