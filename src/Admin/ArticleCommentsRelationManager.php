<?php

declare(strict_types=1);

namespace App\Admin;

use App\Entity\Comment;
use App\Entity\User;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\CreateAction;
use LumineAdmin\Action\DeleteAction;
use LumineAdmin\Action\EditAction;
use LumineAdmin\Field\DateTimeField;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\TextareaField;
use LumineAdmin\Field\TextField;
use LumineAdmin\Relation\AbstractRelationManager;
use Symfony\Component\Security\Core\User\UserInterface;

final class ArticleCommentsRelationManager extends AbstractRelationManager
{
    protected string $relationship = 'comments';

    protected bool $dedicatedPage = true;

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('author')->setLabel('comment.field.author')->hideOnForm(),
            TextareaField::make('content')->setLabel('comment.field.content')->setRows(4),
            DateTimeField::make('createdAt')->setLabel('comment.field.created_at')->hideOnForm(),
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

    public function initializeNewEntity(object $entity, object $parentEntity, ?UserInterface $user): void
    {
        if (!$entity instanceof Comment) {
            return;
        }

        $entity->setAuthor($user instanceof User ? $user->getName() : ($user?->getUserIdentifier() ?? ''));
    }
}
