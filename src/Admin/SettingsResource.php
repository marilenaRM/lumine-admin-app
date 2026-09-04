<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Setting;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\EditAction;
use LumineAdmin\Action\ShowAction;
use LumineAdmin\Attribute\AsAdminResource;
use LumineAdmin\Field\ColorField;
use LumineAdmin\Field\CountryField;
use LumineAdmin\Field\CurrencyField;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\KeyValueField;
use LumineAdmin\Field\LanguageField;
use LumineAdmin\Field\LocaleField;
use LumineAdmin\Field\RangeField;
use LumineAdmin\Field\TextField;
use LumineAdmin\Field\TimezoneField;
use LumineAdmin\Infolist\BadgeEntry;
use LumineAdmin\Infolist\Infolist;
use LumineAdmin\Infolist\KeyValueEntry;
use LumineAdmin\Infolist\Section as InfolistSection;
use LumineAdmin\Infolist\TextEntry;
use LumineAdmin\Resource\AbstractResource;

#[AsAdminResource(label: 'resource.settings.label', icon: 'cog', order: 100)]
final class SettingsResource extends AbstractResource
{
    /**
     * Maps a brand color (Tailwind 500 hex) to a ColorPalette-supported name.
     *
     * @var array<string, string>
     */
    private const array PALETTE_BY_HEX = [
        '#6b7280' => 'gray',
        '#22c55e' => 'green',
        '#ef4444' => 'red',
        '#eab308' => 'yellow',
        '#3b82f6' => 'blue',
        '#6366f1' => 'indigo',
        '#a855f7' => 'purple',
        '#ec4899' => 'pink',
    ];

    public function getEntityClass(): string
    {
        return Setting::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::ColorField,
            ShowcaseFeature::RangeField,
            ShowcaseFeature::KeyValueField,
            ShowcaseFeature::CountryField,
            ShowcaseFeature::CurrencyField,
            ShowcaseFeature::LanguageField,
            ShowcaseFeature::LocaleField,
            ShowcaseFeature::TimezoneField,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('id')
                ->setLabel('settings.field.id')
                ->hideOnForm(),
            ColorField::make('brandColor')
                ->setLabel('settings.field.brand_color'),
            RangeField::make('itemsPerPage')
                ->setLabel('settings.field.items_per_page')
                ->withMin(5)
                ->withMax(100)
                ->withStep(5),
            KeyValueField::make('metadata')
                ->setLabel('settings.field.metadata')
                ->setRows(10)
                ->hideOnIndex(),
            CountryField::make('country')
                ->setLabel('settings.field.country')
                ->withFlag(),
            CurrencyField::make('currency')
                ->setLabel('settings.field.currency')
                ->withDisplayFormat('symbol'),
            LanguageField::make('language')
                ->setLabel('settings.field.language'),
            LocaleField::make('locale')
                ->setLabel('settings.field.locale'),
            TimezoneField::make('timezone')
                ->setLabel('settings.field.timezone'),
        ]);
    }

    public function configureInfolist(): ?Infolist
    {
        return Infolist::make([
            InfolistSection::make('settings.detail.branding', [
                TextEntry::make('brandColor')
                    ->label('settings.field.brand_color'),
                BadgeEntry::make('brandColor')
                    ->label('settings.detail.brand_swatch')
                    ->color(static fn (string $hex): string => self::PALETTE_BY_HEX[strtolower($hex)] ?? 'gray'),
                TextEntry::make('itemsPerPage')
                    ->label('settings.field.items_per_page'),
                KeyValueEntry::make('metadata')
                    ->label('settings.field.metadata'),
                TextEntry::make('country')
                    ->label('settings.field.country'),
                TextEntry::make('currency')
                    ->label('settings.field.currency'),
                TextEntry::make('language')
                    ->label('settings.field.language'),
                TextEntry::make('locale')
                    ->label('settings.field.locale'),
                TextEntry::make('timezone')
                    ->label('settings.field.timezone'),
            ])->description('settings.detail.branding_description')->columns(2),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            ShowAction::make(),
            EditAction::make(),
        ]);
    }
}
