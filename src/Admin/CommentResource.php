<?php

declare(strict_types=1);

namespace App\Admin;

use App\Entity\Comment;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Action\ShowAction;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use Sensiolabs\LumineAdminBundle\Field\DateTimeField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\TextareaField;
use Sensiolabs\LumineAdminBundle\Field\TextField;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;

#[AsAdminResource]
final class CommentResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return Comment::class;
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('author')
                ->setLabel('comment.field.author')
                ->setSortable()
                ->setSearchable(),
            TextareaField::make('content')
                ->setLabel('comment.field.content')
                ->setSearchable()
                ->hideOnIndex(),
            DateTimeField::make('createdAt')
                ->setLabel('comment.field.created_at')
                ->setFormat('d M Y H:i')
                ->setSortable(),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            ShowAction::make(),
        ]);
    }
}
