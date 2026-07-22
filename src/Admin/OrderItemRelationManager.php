<?php

declare(strict_types=1);

namespace App\Admin;

use App\Entity\Product;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Action\CreateAction;
use Sensiolabs\LumineAdminBundle\Action\DeleteAction;
use Sensiolabs\LumineAdminBundle\Action\EditAction;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\ImageField;
use Sensiolabs\LumineAdminBundle\Field\MoneyField;
use Sensiolabs\LumineAdminBundle\Field\NumberField;
use Sensiolabs\LumineAdminBundle\Field\RelationField;
use Sensiolabs\LumineAdminBundle\Relation\AbstractRelationManager;

final class OrderItemRelationManager extends AbstractRelationManager
{
    protected string $relationship = 'items';

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            ImageField::make('productCoverImage')
                ->setLabel('order_item.field.image')
                ->setUploadDir('uploads/images/products')
                ->setThumbnailWidth(56)
                ->setThumbnailHeight(56)
                ->hideOnForm()
                ->hideOnDetail(),
            RelationField::forEntity('product', Product::class)
                ->setLabel('order_item.field.product'),
            NumberField::make('quantity')
                ->setLabel('order_item.field.quantity'),
            MoneyField::make('unitPrice')
                ->setLabel('order_item.field.unit_price'),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            CreateAction::make(),
            EditAction::make(),
            DeleteAction::make(),
        ]);
    }
}
