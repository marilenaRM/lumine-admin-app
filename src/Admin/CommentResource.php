<?php

declare(strict_types=1);

namespace App\Admin;

use App\Entity\Comment;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\ShowAction;
use LumineAdmin\Attribute\AsAdminResource;
use LumineAdmin\Field\DateTimeField;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\TextareaField;
use LumineAdmin\Field\TextField;
use LumineAdmin\Resource\AbstractResource;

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
