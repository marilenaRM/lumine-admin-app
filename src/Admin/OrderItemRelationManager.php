<?php

declare(strict_types=1);

namespace App\Admin;

use App\Entity\Product;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\CreateAction;
use LumineAdmin\Action\DeleteAction;
use LumineAdmin\Action\EditAction;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\ImageField;
use LumineAdmin\Field\MoneyField;
use LumineAdmin\Field\NumberField;
use LumineAdmin\Field\RelationField;
use LumineAdmin\Relation\AbstractRelationManager;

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
