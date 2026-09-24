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
use LumineAdmin\Field\MoneyField;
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

            MoneyField::make('monthlySalary')
                ->setLabel('quote.field.monthly_salary')
                ->withVisibleWhen('billingType', 'eq', 'salary')
                ->withRequiredWhen('billingType', 'eq', 'salary'),

            MoneyField::make('dailyRate')
                ->setLabel('quote.field.daily_rate')
                ->withVisibleWhen('billingType', 'eq', 'hourly')
                ->withRequiredWhen('billingType', 'eq', 'hourly'),

            NumberField::make('daysRequested')
                ->setLabel('quote.field.days_requested'),

            NumberField::make('taxRate')
                ->setLabel('quote.field.tax_rate')
                ->withRequiredWhen('billingType', 'eq', 'hourly')
                ->withDisabledWhen('billingType', 'eq', 'salary'),

            MoneyField::make('amount')
                ->setLabel('quote.field.amount')
                ->withComputedFrom(
                    ['billingType', 'dailyRate', 'monthlySalary', 'daysRequested'],
                    static fn (array $v): string => self::centsToString(self::computeAmountCents($v))
                ),

            MoneyField::make('totalAmount')
                ->setLabel('quote.field.total_amount')
                ->withComputedFrom(
                    ['billingType', 'dailyRate', 'monthlySalary', 'daysRequested', 'taxRate'],
                    static function (array $v): string {
                        $amountCents = self::computeAmountCents($v);
                        // Ten-thousandths of a percent: taxRate is a plain NumberField with no
                        // scale restriction, so it can carry more than two decimals (e.g. 8.875%).
                        $taxUnits = (int) round(((float) ($v['taxRate'] ?? 20)) * 10_000);

                        return self::centsToString($amountCents + self::roundHalfAwayFromZero($amountCents * $taxUnits, 1_000_000));
                    }
                ),
        ]);
    }

    /**
     * Converts a decimal money string (or numeric preview value) to integer cents,
     * avoiding float drift in the closures above (BKL-351).
     */
    private static function toCents(mixed $value): int
    {
        if ($value === null || $value === '') {
            return 0;
        }

        return (int) round(((float) $value) * 100);
    }

    private static function centsToString(int $cents): string
    {
        return ($cents < 0 ? '-' : '') . sprintf('%d.%02d', intdiv(abs($cents), 100), abs($cents) % 100);
    }

    private static function computeAmountCents(array $v): int
    {
        $days = (int) round((float) ($v['daysRequested'] ?? 0));

        return ($v['billingType'] ?? '') === 'hourly'
            ? self::toCents($v['dailyRate'] ?? null) * $days
            : (int) round((self::toCents($v['monthlySalary'] ?? null) * $days) / 20);
    }

    /**
     * Integer division rounded half away from zero (symmetric for negative
     * amounts), used to apply the tax rate — expressed as an integer unit, not a
     * float percentage — without float drift (BKL-351).
     */
    private static function roundHalfAwayFromZero(int $numerator, int $denominator): int
    {
        $sign = $numerator < 0 ? -1 : 1;

        return $sign * intdiv(abs($numerator) + intdiv($denominator, 2), $denominator);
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
