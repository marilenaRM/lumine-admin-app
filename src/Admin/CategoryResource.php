<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Category;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\CreateAction;
use LumineAdmin\Action\DeleteAction;
use LumineAdmin\Action\EditAction;
use LumineAdmin\Action\ShowAction;
use LumineAdmin\Attribute\AsAdminResource;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\OneToManyField;
use LumineAdmin\Field\TextField;
use LumineAdmin\Resource\AbstractResource;

#[AsAdminResource(label: 'resource.category.label', icon: 'tag', order: 5)]
final class CategoryResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return Category::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::OneToManyField,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('name')
                ->setLabel('category.field.name')
                ->setSortable()
                ->setSearchable(),
            OneToManyField::make('products')
                ->setLabel('category.field.products')
                ->setColumns(['name', 'price']),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            CreateAction::make(),
            ShowAction::make(),
            EditAction::make(),
            DeleteAction::make(),
        ]);
    }
}
