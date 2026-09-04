<?php

declare(strict_types=1);

namespace App\Admin;

use App\Entity\Product;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\EditAction;
use LumineAdmin\Attribute\AsAdminResource;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\TextField;
use LumineAdmin\Resource\AbstractResource;

#[AsAdminResource(label: 'resource.featured_product.label', slug: 'product-featured', order: 4)]
final class FeaturedProductResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return Product::class;
    }

    public function findDataItem(int|string $id): ?object
    {
        $product = $this->em->getRepository($this->getEntityClass())->find($id);
        if (!$product instanceof Product || !$product->isInStock()) {
            return null;
        }

        return $product;
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('name')->setLabel('product.field.name')->setSortable()->setSearchable(),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            EditAction::make(),
        ]);
    }
}
