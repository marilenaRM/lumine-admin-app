<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Quote;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\CreateAction;
use LumineAdmin\Action\DeleteAction;
use LumineAdmin\Action\EditAction;
use LumineAdmin\Action\ShowAction;
use LumineAdmin\Attribute\AsAdminResource;
use LumineAdmin\Field\ChoiceField;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\NumberField;
use LumineAdmin\Resource\AbstractResource;

/**
 * Demonstrates the full reactive field API (withVisibleWhen, withDisabledWhen,
 * withRequiredWhen, withComputedFrom) introduced in BKL-105.
 *
 * LiveComponent was evaluated but rejected — it would require a LiveProp for
 * every form field value, conflicting with the existing Symfony Form component
 * flow and adding full page re-render overhead for each keystroke.
 */
#[AsAdminResource(label: 'resource.quote.label', slug: 'quote', icon: 'document-text', order: 99)]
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
                ->setLabel('quote.field.billing_type')
                ->setChoices(['quote.billing_type.salary' => 'salary', 'quote.billing_type.hourly' => 'hourly']),

            NumberField::make('monthlySalary')
                ->setLabel('quote.field.monthly_salary')
                ->withVisibleWhen('billingType', 'eq', 'salary')
                ->withRequiredWhen('billingType', 'eq', 'salary'),

            NumberField::make('dailyRate')
                ->setLabel('quote.field.daily_rate')
                ->withVisibleWhen('billingType', 'eq', 'hourly')
                ->withRequiredWhen('billingType', 'eq', 'hourly'),

            NumberField::make('daysRequested')
                ->setLabel('quote.field.days_requested'),

            NumberField::make('taxRate')
                ->setLabel('quote.field.tax_rate')
                ->withRequiredWhen('billingType', 'eq', 'hourly')
                ->withDisabledWhen('billingType', 'eq', 'salary'),

            NumberField::make('amount')
                ->setLabel('quote.field.amount')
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
                ->setLabel('quote.field.total_amount')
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
