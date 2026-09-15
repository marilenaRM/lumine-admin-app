<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Department;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\CreateAction;
use LumineAdmin\Action\DeleteAction;
use LumineAdmin\Action\EditAction;
use LumineAdmin\Action\ShowAction;
use LumineAdmin\Attribute\AsAdminResource;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\TextareaField;
use LumineAdmin\Field\TextField;
use LumineAdmin\Filter\FilterCollection;
use LumineAdmin\Filter\TextFilter;
use LumineAdmin\Resource\AbstractResource;

#[AsAdminResource(label: 'resource.department.label', icon: 'squares-2x2', order: 20)]
final class DepartmentResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return Department::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::Filters,
            ShowcaseFeature::GlobalSearch,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('code')
                ->setLabel('department.field.code')
                ->setSortable(),
            TextField::make('name')
                ->setLabel('department.field.name')
                ->setSortable()
                ->setSearchable(),
            TextareaField::make('description')
                ->setLabel('department.field.description')
                ->hideOnIndex(),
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

    public function configureFilters(): FilterCollection
    {
        return FilterCollection::make([
            TextFilter::make('name')->setLabel('department.filter.name'),
        ]);
    }

    public function isGloballySearchable(): bool
    {
        return true;
    }

    public function configureGlobalSearchFields(): array
    {
        return ['name', 'code'];
    }
}
