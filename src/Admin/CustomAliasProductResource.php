<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Product;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use Sensiolabs\LumineAdminBundle\Field\BooleanField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\TextField;
use Sensiolabs\LumineAdminBundle\Filter\BooleanFilter;
use Sensiolabs\LumineAdminBundle\Filter\FilterCollection;
use Sensiolabs\LumineAdminBundle\Filter\TextFilter;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;

#[AsAdminResource(label: 'resource.custom_alias_product.label', slug: 'product-custom-alias', order: 9)]
final class CustomAliasProductResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return Product::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::QueryBuilderAlias,
            ShowcaseFeature::Filters,
        );
    }

    public function findDataCollection(): \Doctrine\ORM\QueryBuilder
    {
        return $this->em->getRepository($this->getEntityClass())
            ->createQueryBuilder('product');
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('name')->setLabel('product.field.name')->setSortable()->setSearchable(),
            BooleanField::make('inStock')->setLabel('product.field.in_stock'),
        ]);
    }

    public function configureFilters(): FilterCollection
    {
        return FilterCollection::make([
            TextFilter::make('name')->setLabel('product.filter.name'),
            BooleanFilter::make('inStock')->setLabel('product.filter.in_stock'),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([]);
    }
}
