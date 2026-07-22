<?php

declare(strict_types=1);

namespace App\Security;

use App\Admin\LockedProductResource;
use App\Admin\PrivateProductResource;
use Sensiolabs\LumineAdminBundle\Security\AdminAuthorizationSubject;
use Sensiolabs\LumineAdminBundle\Security\AdminPermission;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\AccessDecisionManagerInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Vote;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

final class ProductAdminVoter extends Voter
{
    public function __construct(
        private readonly AccessDecisionManagerInterface $accessDecisionManager,
    ) {}

    protected function supports(string $attribute, mixed $subject): bool
    {
        return $subject instanceof AdminAuthorizationSubject
            && ($subject->resource instanceof LockedProductResource || $subject->resource instanceof PrivateProductResource)
            && AdminPermission::tryFrom($attribute) !== null;
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token, ?Vote $vote = null): bool
    {
        if (!$subject instanceof AdminAuthorizationSubject) {
            return false;
        }

        $permission = AdminPermission::from($attribute);

        if ($subject->resource instanceof PrivateProductResource) {
            return !in_array($permission, [AdminPermission::List, AdminPermission::View, AdminPermission::Export], true)
                || $this->isSuperAdmin($token);
        }

        return match ($permission) {
            AdminPermission::List, AdminPermission::View, AdminPermission::Create => false,
            AdminPermission::Edit => $this->isSuperAdmin($token),
            default => true,
        };
    }

    private function isSuperAdmin(TokenInterface $token): bool
    {
        return $this->accessDecisionManager->decide($token, ['ROLE_SUPER_ADMIN']);
    }
}
