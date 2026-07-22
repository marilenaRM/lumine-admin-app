<?php

declare(strict_types=1);

namespace App\Admin\Showcase;

/**
 * Catalog of bundle capabilities the demo pages showcase (BKL-242).
 *
 * Each case maps to a translated label (`showcase.<value>` in messages.*.yaml)
 * and a documentation page. Resources and dashboards build their
 * getShowcasedFeatures() list from these cases via {@see descriptors()},
 * so labels and doc links stay defined once.
 */
enum ShowcaseFeature: string
{
    // Fields
    case VariedFields = 'varied_fields';
    case CustomField = 'custom_field';
    case RichText = 'rich_text';
    case SlugField = 'slug_field';
    case CollectionField = 'collection_field';
    case TagsField = 'tags_field';
    case PasswordField = 'password_field';
    case StackedColumn = 'stacked_column';
    case Copyable = 'copyable';
    case EnumColors = 'enum_colors';
    case BadgeIcons = 'badge_icons';
    case ColorField = 'color_field';
    case RangeField = 'range_field';
    case KeyValueField = 'key_value_field';
    case FileField = 'file_field';
    case MediaField = 'media_field';
    case ReactiveFields = 'reactive_fields';
    case BuilderField = 'builder_field';
    case TableSummary = 'table_summary';
    case FormTabs = 'form_tabs';
    case OneToManyField = 'one_to_many_field';
    case UrlField = 'url_field';
    case TelephoneField = 'telephone_field';
    case PercentField = 'percent_field';
    case HiddenField = 'hidden_field';
    case IdField = 'id_field';
    case CountryField = 'country_field';
    case CurrencyField = 'currency_field';
    case LanguageField = 'language_field';
    case LocaleField = 'locale_field';
    case TimezoneField = 'timezone_field';
    case CodeEditorField = 'code_editor_field';
    case AvatarField = 'avatar_field';
    case ArrayField = 'array_field';

    // Resources
    case Wizard = 'wizard';
    case RepeaterField = 'repeater_field';
    case TableTabs = 'table_tabs';
    case TableGroups = 'table_groups';
    case ToggleableColumns = 'toggleable_columns';
    case GlobalSearch = 'global_search';
    case SoftDelete = 'soft_delete';
    case Reorderable = 'reorderable';
    case Polling = 'polling';
    case StatsCards = 'stats_cards';
    case CustomDataProvider = 'custom_data_provider';
    case QueryBuilderAlias = 'query_builder_alias';

    // Actions
    case ModalAction = 'modal_action';
    case BulkDelete = 'bulk_delete';
    case BulkAction = 'bulk_action';
    case ExportCsv = 'export_csv';
    case ExportXlsx = 'export_xlsx';
    case ImportCsv = 'import_csv';
    case ActionGroups = 'action_groups';
    case ForceDelete = 'force_delete';
    case ActionLifecycle = 'action_lifecycle';
    case Notifications = 'notifications';

    // Filters
    case Filters = 'filters';

    // Infolist
    case Infolist = 'infolist';

    // Security
    case RequireRole = 'require_role';
    case FieldPermissions = 'field_permissions';

    // Relations
    case RelationManager = 'relation_manager';

    // Dashboards
    case DashboardWidgets = 'dashboard_widgets';
    case DashboardCharts = 'dashboard_charts';
    case ServiceWidget = 'service_widget';
    case DashboardFilters = 'dashboard_filters';

    private const DOC_BASE = 'https://github.com/marilenaRM/lumine-admin-bundle/blob/main/docs/';

    /**
     * Ordered category slugs used by the features index (BKL-243) to group and
     * sort features. Each slug maps to a `page.features.category.<slug>` label.
     *
     * @var list<string>
     */
    public const CATEGORY_ORDER = [
        'fields',
        'crud',
        'filters',
        'actions',
        'relations',
        'infolist',
        'dashboards',
        'security',
    ];

    /**
     * @param ShowcaseFeature ...$features
     *
     * @return list<array{key: string, label: string, doc: string}>
     */
    public static function descriptors(self ...$features): array
    {
        return array_map(static fn (self $f): array => $f->descriptor(), $features);
    }

    /**
     * @return array{key: string, label: string, doc: string}
     */
    public function descriptor(): array
    {
        return [
            'key' => $this->value,
            'label' => 'showcase.' . $this->value,
            'doc' => self::DOC_BASE . $this->docPage(),
        ];
    }

    /**
     * Category slug this feature belongs to, one of {@see self::CATEGORY_ORDER}.
     */
    public function category(): string
    {
        return match ($this) {
            self::VariedFields, self::CustomField, self::RichText, self::SlugField,
            self::CollectionField, self::TagsField, self::PasswordField, self::StackedColumn,
            self::Copyable, self::EnumColors, self::BadgeIcons, self::ColorField,
            self::RangeField, self::KeyValueField, self::FileField, self::MediaField,
            self::ReactiveFields, self::BuilderField, self::TableSummary, self::FormTabs,
            self::OneToManyField, self::UrlField, self::TelephoneField, self::PercentField,
            self::HiddenField, self::IdField, self::CountryField, self::CurrencyField,
            self::LanguageField, self::LocaleField, self::TimezoneField,
            self::CodeEditorField, self::AvatarField, self::ArrayField => 'fields',

            self::Wizard, self::RepeaterField, self::TableTabs, self::TableGroups,
            self::ToggleableColumns, self::GlobalSearch, self::SoftDelete, self::Reorderable,
            self::Polling, self::CustomDataProvider, self::QueryBuilderAlias => 'crud',

            self::ModalAction, self::BulkDelete, self::BulkAction, self::ExportCsv,
            self::ExportXlsx, self::ImportCsv, self::ActionGroups, self::ForceDelete,
            self::ActionLifecycle, self::Notifications => 'actions',

            self::Filters => 'filters',

            self::RelationManager => 'relations',

            self::Infolist => 'infolist',

            self::RequireRole, self::FieldPermissions => 'security',

            self::StatsCards, self::DashboardWidgets, self::DashboardCharts,
            self::ServiceWidget, self::DashboardFilters => 'dashboards',
        };
    }

    private function docPage(): string
    {
        return match ($this) {
            self::VariedFields, self::CustomField, self::RichText, self::SlugField,
            self::CollectionField, self::TagsField, self::PasswordField, self::StackedColumn,
            self::Copyable, self::EnumColors, self::BadgeIcons, self::ColorField,
            self::RangeField, self::KeyValueField, self::FileField, self::MediaField,
            self::ReactiveFields, self::BuilderField, self::TableSummary, self::FormTabs,
            self::OneToManyField, self::UrlField, self::TelephoneField, self::PercentField,
            self::HiddenField, self::IdField, self::CountryField, self::CurrencyField,
            self::LanguageField, self::LocaleField, self::TimezoneField,
            self::CodeEditorField, self::AvatarField, self::ArrayField => 'fields.md',

            self::Wizard, self::RepeaterField, self::TableTabs, self::TableGroups,
            self::ToggleableColumns, self::GlobalSearch, self::SoftDelete, self::Reorderable,
            self::Polling, self::QueryBuilderAlias => 'resources.md',

            self::CustomDataProvider => 'public-api.md',

            self::ModalAction, self::BulkDelete, self::BulkAction, self::ExportCsv,
            self::ExportXlsx, self::ImportCsv, self::ActionGroups,
            self::ForceDelete, self::ActionLifecycle, self::Notifications => 'actions.md',

            self::Filters => 'filters.md',

            self::Infolist => 'infolists.md',

            self::RequireRole, self::FieldPermissions => 'security.md',

            self::RelationManager => 'relations.md',

            self::StatsCards, self::DashboardWidgets, self::DashboardCharts,
            self::ServiceWidget, self::DashboardFilters => 'dashboard.md',
        };
    }
}
