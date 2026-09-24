<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Field\ProductPriceField;
use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Category;
use App\Entity\Product;
use App\Entity\Tag;
use Doctrine\ORM\EntityManagerInterface;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\DataProvider\DataProviderInterface;
use LumineAdmin\Action\BulkActionCollection;
use LumineAdmin\Action\BulkDeleteAction;
use LumineAdmin\Action\CreateAction;
use LumineAdmin\Action\DeleteAction;
use LumineAdmin\Action\EditAction;
use LumineAdmin\Action\ExportAction;
use LumineAdmin\Action\ModalAction;
use LumineAdmin\Action\ModalActionCollection;
use LumineAdmin\Action\RowAction;
use LumineAdmin\Action\RowActionCollection;
use LumineAdmin\Action\ShowAction;
use LumineAdmin\Attribute\AsAdminResource;
use LumineAdmin\Dashboard\Widget\StatsCard;
use LumineAdmin\Field\BooleanField;
use LumineAdmin\Field\DateTimeField;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\ImageField;
use LumineAdmin\Field\MediaField;
use LumineAdmin\Field\MoneyField;
use LumineAdmin\Field\NumberField;
use LumineAdmin\Field\PercentField;
use LumineAdmin\Field\RelationField;
use LumineAdmin\Field\Section;
use LumineAdmin\Field\TextareaField;
use LumineAdmin\Field\TextField;
use LumineAdmin\Filter\BooleanFilter;
use LumineAdmin\Filter\DateRangeFilter;
use LumineAdmin\Filter\EntityFilter;
use LumineAdmin\Filter\FilterCollection;
use LumineAdmin\Filter\FilterLayout;
use LumineAdmin\Filter\NumberRangeFilter;
use LumineAdmin\Filter\QueryBuilderFilter;
use LumineAdmin\Filter\SelectFilter;
use LumineAdmin\Filter\TextFilter;
use LumineAdmin\Resource\AbstractResource;
use LumineAdmin\Resource\ResourceListState;
use Symfony\Component\Translation\TranslatableMessage;

#[AsAdminResource(label: 'resource.product.label', icon: 'shopping-bag', order: 2)]
final class ProductResource extends AbstractResource
{
    public function __construct()
    {
        parent::__construct();
        $this->setBadge(fn (EntityManagerInterface $em) => $em->getRepository(Product::class)->count(['inStock' => false]));
        $this->setBadgeColor('red');
    }

    public function getEntityClass(): string
    {
        return Product::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::VariedFields,
            ShowcaseFeature::CustomField,
            ShowcaseFeature::ToggleableColumns,
            ShowcaseFeature::StatsCards,
            ShowcaseFeature::Filters,
            ShowcaseFeature::ModalAction,
            ShowcaseFeature::ExportXlsx,
            ShowcaseFeature::GlobalSearch,
            ShowcaseFeature::PercentField,
            ShowcaseFeature::MediaField,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('name')
                ->setLabel('product.field.name')
                ->setSortable()
                ->setSearchable(),
            ImageField::make('coverImage')
                ->setLabel('product.field.image')
                ->toggleable()
                ->setUploadDir('uploads/images/products')
                ->setDeleteOrphans()
                ->setThumbnailWidth(56)
                ->setThumbnailHeight(56),
            TextareaField::make('description')
                ->setLabel('product.field.description')
                ->setRows(5)
                ->hideOnIndex(),
            Section::make('product.section.pricing')
                ->withDescription('product.section.pricing_description')
                ->withColumns(2)
                ->withFields([
                    ProductPriceField::make('priceListing')
                        ->setLabel('product.field.price_listing')
                        ->hideOnForm()
                        ->hideOnDetail(),
                    MoneyField::make('price')
                        ->setLabel('product.field.price')
                        ->setCurrency('EUR')
                        ->setSortable()
                        ->hideOnIndex(),
                    PercentField::make('discountPercent')
                        ->setLabel('product.field.discount_percent')
                        ->hideOnForm(),
                    BooleanField::make('inStock')
                        ->setLabel('product.field.in_stock'),
                ]),
            Section::make('product.section.classification')
                ->withDescription('product.section.classification_description')
                ->withCollapsible()
                ->withFields([
                    RelationField::forEntity('category', Category::class, 'name')
                        ->setLabel('product.field.category')
                        ->toggleable()
                        ->nullable()
                        ->searchable('category')
                        ->withAllowCreate('category')
                        ->setQueryBuilder(fn ($repo) => $repo->createQueryBuilder('c')->orderBy('c.name', 'ASC')),
                    RelationField::forEntity('tags', Tag::class, 'name')
                        ->setLabel('product.field.tags')
                        ->setChoiceLabel(fn (Tag $tag): string => sprintf('%s #%d', $tag->getName(), $tag->getId()))
                        ->multiple()
                        ->searchable('tag', 'name', 15)
                        ->withAllowCreate('tag')
                        ->setQueryBuilder(fn ($repo) => $repo->createQueryBuilder('t')->orderBy('t.name', 'ASC')),
                ]),
            DateTimeField::make('createdAt')
                ->setLabel('product.field.created_at')
                ->toggleable()
                ->setFormat('Y-m-d H:i')
                ->setSortable()
                ->hideOnForm(),
            MediaField::make('mediaFiles')
                ->setLabel('product.field.media_files')
                ->withUploadDir('uploads/products')
                ->withAllowedMimeTypes(['image/jpeg', 'image/png', 'image/webp'])
                ->withMaxFiles(5)
                ->withMaxSize('5M')
                ->withDeleteOrphans()
                ->hideOnIndex(),
        ]);
    }

    public function configureFilters(): FilterCollection
    {
        return FilterCollection::make([
            TextFilter::make('name')->setLabel('product.filter.name'),
            BooleanFilter::make('inStock')->setLabel('product.filter.in_stock'),
            NumberRangeFilter::make('price')->setLabel('product.filter.price')->withMin(0),
            DateRangeFilter::make('createdAt')->setLabel('product.filter.created_at'),
            EntityFilter::make('category')->setLabel('product.filter.category'),
            SelectFilter::make('tags_filter')
                ->withField('tags')
                ->setLabel('product.filter.tags')
                ->options(fn (EntityManagerInterface $em) => $em->getRepository(Tag::class)->findAll())
                ->multiple()
                ->asCollectionRelation(),
            QueryBuilderFilter::make('advanced')
                ->setLabel('product.filter.advanced')
                ->addTextField('name', 'product.field.name')
                ->addBooleanField('inStock', 'product.field.in_stock')
                ->addNumberField('price', 'product.field.price')
                ->addDateField('createdAt', 'product.field.created_at')
                ->addRelationField('category', 'product.field.category', 'name'),
        ]);
    }

    public function getFilterLayout(): FilterLayout
    {
        return FilterLayout::CollapsiblePanel;
    }

    public function configureListWidgets(): array
    {
        return [
            StatsCard::make('product.widget.total')
                ->withIcon('shopping-bag')
                ->withDescription('product.widget.filtered_description')
                ->withValue(function (EntityManagerInterface $em, ResourceListState $state): int {
                    $qb = $this->buildFilteredQueryBuilder($em, $this->configureFields(), $state->toCriteria());
                    $alias = $qb->getRootAliases()[0];

                    return (int) $qb->select(sprintf('COUNT(%s)', $alias))
                        ->resetDQLPart('orderBy')
                        ->getQuery()
                        ->getSingleScalarResult();
                }),
            StatsCard::make('product.widget.in_stock')
                ->withIcon('check-circle')
                ->withDescription('product.widget.filtered_description')
                ->withValue(function (EntityManagerInterface $em, ResourceListState $state): int {
                    $qb = $this->buildFilteredQueryBuilder($em, $this->configureFields(), $state->toCriteria());
                    $alias = $qb->getRootAliases()[0];

                    return (int) $qb->select(sprintf('COUNT(%s)', $alias))
                        ->andWhere(sprintf('%s.inStock = :list_widget_in_stock', $alias))
                        ->setParameter('list_widget_in_stock', true)
                        ->resetDQLPart('orderBy')
                        ->getQuery()
                        ->getSingleScalarResult();
                }),
            StatsCard::make('product.widget.average_price')
                ->withIcon('currency-euro')
                ->withDescription('product.widget.filtered_description')
                ->withValue(function (EntityManagerInterface $em, ResourceListState $state): string {
                    $qb = $this->buildFilteredQueryBuilder($em, $this->configureFields(), $state->toCriteria());
                    $alias = $qb->getRootAliases()[0];
                    $average = $qb->select(sprintf('AVG(%s.price)', $alias))
                        ->resetDQLPart('orderBy')
                        ->getQuery()
                        ->getSingleScalarResult();

                    return sprintf('€%.2f', (float) $average);
                }),
        ];
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            CreateAction::make()->withShortcut('alt+n'),
            ShowAction::make(),
            EditAction::make(),
            DeleteAction::make()->requireRole('ROLE_SUPER_ADMIN'),
            ExportAction::make()
                ->withFormats(['csv', 'xlsx'])
                ->withTooltip('product.action.export_tooltip')
                ->requireRole('ROLE_SUPER_ADMIN'),
        ]);
    }

    public function configureBulkActions(): BulkActionCollection
    {
        return BulkActionCollection::make([
            BulkDeleteAction::make()->requireRole('ROLE_SUPER_ADMIN'),
        ]);
    }

    public function configureRowActions(): RowActionCollection
    {
        return RowActionCollection::make([
            RowAction::make('show_product')
                ->setLabel('product.action.show_product')
                ->setRoute('admin_resource_show', fn (object $entity) => [
                    'resourceSlug' => 'product',
                    'id' => $entity->getId(),
                ]),
        ]);
    }

    public function isGloballySearchable(): bool
    {
        return true;
    }

    /** @return list<string> */
    public function configureGlobalSearchFields(): array
    {
        return ['name', 'description'];
    }

    public function configureModalActions(): ModalActionCollection
    {
        return ModalActionCollection::make([
            ModalAction::make('applyDiscount')
                ->setLabel('product.action.apply_discount')
                ->setIcon('percent')
                ->form([
                    NumberField::make('percent')
                        ->setLabel('product.field.discount_percent')
                        ->setMin(1)
                        ->setMax(100),
                ])
                ->validateUsing(static fn (object $record): ?TranslatableMessage => $record instanceof Product && (float) $record->getPrice() <= 0
                    ? new TranslatableMessage('product.action.discount_requires_positive_price')
                    : null)
                ->action(fn (object $record, array $data, DataProviderInterface $dataProvider) => $record->applyDiscount((int) $data['percent']))
                ->requireRole('ROLE_SUPER_ADMIN'),
        ]);
    }

    public function canCreate(): bool|string
    {
        return 'ROLE_ADMIN';
    }

    public function canEdit(): bool|string
    {
        return 'ROLE_ADMIN';
    }

    public function canDelete(): bool|string
    {
        return 'ROLE_ADMIN';
    }
}
