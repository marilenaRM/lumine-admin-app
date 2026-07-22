<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Article;
use App\Form\TextBlockType;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Action\EditAction;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use Sensiolabs\LumineAdminBundle\Field\BuilderBlockDefinition;
use Sensiolabs\LumineAdminBundle\Field\BuilderField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\TextField;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;

#[AsAdminResource(label: 'Builder Articles', slug: 'article-builder')]
final class ArticleBuilderResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return Article::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::BuilderField,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('title')->setLabel('Title'),
            BuilderField::make('content')
                ->addBlock(
                    BuilderBlockDefinition::make('text', 'Text block', TextBlockType::class)
                )
                ->setLabel('Content')
                ->hideOnIndex(),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            EditAction::make(),
        ]);
    }
}
