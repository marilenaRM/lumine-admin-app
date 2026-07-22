<?php

declare(strict_types=1);

namespace App\Admin;

use App\Entity\Product;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\TextField;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;

#[AsAdminResource(label: 'resource.instock_product.label', slug: 'product-instock', order: 3)]
final class InStockProductResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return Product::class;
    }

    public function findDataCollection(): \Doctrine\ORM\QueryBuilder
    {
        return $this->em->getRepository($this->getEntityClass())
            ->createQueryBuilder('e')
            ->andWhere('e.inStock = true');
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('name')->setLabel('product.field.name')->setSortable()->setSearchable(),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([]);
    }
}
