<?php

declare(strict_types=1);

namespace App\Admin;

use App\Entity\Comment;
use App\Entity\User;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Action\CreateAction;
use Sensiolabs\LumineAdminBundle\Action\DeleteAction;
use Sensiolabs\LumineAdminBundle\Action\EditAction;
use Sensiolabs\LumineAdminBundle\Field\DateTimeField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\TextareaField;
use Sensiolabs\LumineAdminBundle\Field\TextField;
use Sensiolabs\LumineAdminBundle\Relation\AbstractRelationManager;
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
