<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Tag;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\ActionPlacement;
use LumineAdmin\Action\CreateAction;
use LumineAdmin\Action\DeleteAction;
use LumineAdmin\Action\EditAction;
use LumineAdmin\Action\ExportAction;
use LumineAdmin\Attribute\AsAdminResource;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\TextField;
use LumineAdmin\Resource\AbstractResource;

#[AsAdminResource(label: 'resource.tag.label', icon: 'tag', order: 5)]
final class TagResource extends AbstractResource
{
    public function __construct()
    {
        parent::__construct();
        $this->reorderable();
    }

    public function getEntityClass(): string
    {
        return Tag::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::Reorderable,
            ShowcaseFeature::ExportCsv,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('name')
                ->setLabel('tag.field.name')
                ->setSortable()
                ->setSearchable(),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            CreateAction::make(),
            ExportAction::make()
                ->withPlacement(ActionPlacement::Header)
                ->withLabel('tag.action.export')
                ->withColor('primary'),
            EditAction::make(),
            DeleteAction::make(),
        ]);
    }
}
