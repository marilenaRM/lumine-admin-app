<?php

declare(strict_types=1);

namespace App\Security;

use App\Admin\UserResource;
use App\Entity\User;
use Sensiolabs\LumineAdminBundle\Security\AdminAuthorizationSubject;
use Sensiolabs\LumineAdminBundle\Security\AdminPermission;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\AccessDecisionManagerInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Vote;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

final class UserAdminVoter extends Voter
{
    public function __construct(
        private readonly AccessDecisionManagerInterface $accessDecisionManager,
    ) {}

    protected function supports(string $attribute, mixed $subject): bool
    {
        return $subject instanceof AdminAuthorizationSubject
            && $subject->resource instanceof UserResource
            && AdminPermission::tryFrom($attribute) !== null;
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token, ?Vote $vote = null): bool
    {
        if (!$subject instanceof AdminAuthorizationSubject) {
            return false;
        }

        $permission = AdminPermission::from($attribute);
        $record = $subject->record;
        $isSuperAdmin = $this->accessDecisionManager->decide($token, ['ROLE_SUPER_ADMIN']);

        if ($permission === AdminPermission::Delete && !$isSuperAdmin) {
            return false;
        }

        if (!$record instanceof User) {
            return true;
        }

        return match ($permission) {
            AdminPermission::Edit => !in_array('ROLE_SUPER_ADMIN', $record->getRoles(), true) || $isSuperAdmin,
            AdminPermission::View => $record->isActive() || $isSuperAdmin,
            AdminPermission::Delete, AdminPermission::Restore => !$token->getUser() instanceof User
                || $token->getUser()->getId() !== $record->getId(),
            default => true,
        };
    }
}
