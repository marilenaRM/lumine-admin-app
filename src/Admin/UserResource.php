<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\User;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Action\ActionPlacement;
use Sensiolabs\LumineAdminBundle\Action\CreateAction;
use Sensiolabs\LumineAdminBundle\Action\DeleteAction;
use Sensiolabs\LumineAdminBundle\Action\EditAction;
use Sensiolabs\LumineAdminBundle\Action\ImportAction;
use Sensiolabs\LumineAdminBundle\Action\ShowAction;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use Sensiolabs\LumineAdminBundle\Field\AvatarField;
use Sensiolabs\LumineAdminBundle\Field\BooleanField;
use Sensiolabs\LumineAdminBundle\Field\DateTimeField;
use Sensiolabs\LumineAdminBundle\Field\EmailField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\HiddenField;
use Sensiolabs\LumineAdminBundle\Field\IdField;
use Sensiolabs\LumineAdminBundle\Field\PasswordField;
use Sensiolabs\LumineAdminBundle\Field\StackedColumn;
use Sensiolabs\LumineAdminBundle\Field\Tabs;
use Sensiolabs\LumineAdminBundle\Field\TelephoneField;
use Sensiolabs\LumineAdminBundle\Field\TextField;
use Sensiolabs\LumineAdminBundle\Field\UrlField;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;
use Symfony\Component\Translation\TranslatableMessage;

#[AsAdminResource(label: 'resource.user.label', icon: 'user', order: 1)]
final class UserResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return User::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::StackedColumn,
            ShowcaseFeature::Copyable,
            ShowcaseFeature::FormTabs,
            ShowcaseFeature::PasswordField,
            ShowcaseFeature::GlobalSearch,
            ShowcaseFeature::RequireRole,
            ShowcaseFeature::ImportCsv,
            ShowcaseFeature::UrlField,
            ShowcaseFeature::TelephoneField,
            ShowcaseFeature::HiddenField,
            ShowcaseFeature::IdField,
            ShowcaseFeature::AvatarField,
            ShowcaseFeature::FieldPermissions,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            IdField::make('id')
                ->setLabel('user.field.id'),
            AvatarField::make('avatar')
                ->setLabel('user.field.avatar')
                ->withNameField('name')
                ->withSize(36)
                ->hideOnForm(),
            StackedColumn::make('identity')
                ->withLabel('user.identity')
                ->withFields([
                    TextField::make('name')
                        ->setLabel('user.field.name')
                        ->setSortable()
                        ->setSearchable(),
                    EmailField::make('email')
                        ->setSortable()
                        ->setSearchable()
                        ->copyable(),
                ]),
            Tabs::make()
                ->tab('user.tab.status', [
                    BooleanField::make('isActive')
                        ->setLabel('user.field.is_active'),
                    DateTimeField::make('createdAt')
                        ->setLabel('user.field.created_at')
                        ->setSortable()
                        ->readOnlyWhen(fn () => true),
                ])
                ->tab('user.tab.contact', [
                    UrlField::make('website')
                        ->setLabel('user.field.website'),
                    TelephoneField::make('phone')
                        ->setLabel('user.field.phone'),
                ])
                ->tab('user.tab.security', [
                    PasswordField::make('password')
                        ->setLabel('user.field.password')
                        ->withConfirmation()
                        ->hashOnSave(static fn (string $v): string => password_hash($v, PASSWORD_BCRYPT))
                        ->hideOnIndex()
                        ->hideOnDetail()
                        ->setPermission('ROLE_SUPER_ADMIN'),
                ]),
            HiddenField::make('referralSource'),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            CreateAction::make(),
            ShowAction::make(),
            EditAction::make(),
            DeleteAction::make()->requireRole('ROLE_SUPER_ADMIN'),
            ImportAction::make()
                ->withPlacement(ActionPlacement::Header)
                ->withLabel('Import users (CSV)')
                ->withColumns(['name', 'email', 'roles'])
                ->withHandler(function (array $row, \Sensiolabs\LumineAdminBundle\DataProvider\DataProviderInterface $provider): string|TranslatableMessage|null {
                    if (empty($row['name']) || empty($row['email'])) {
                        return new TranslatableMessage('user.import.error.required_columns');
                    }
                    if (!filter_var($row['email'], FILTER_VALIDATE_EMAIL)) {
                        return new TranslatableMessage('user.import.error.invalid_email', [
                            '%email%' => $row['email'],
                        ]);
                    }
                    $roles = array_values(array_filter(array_map('trim', explode('|', (string) ($row['roles'] ?? '')))));
                    $user = new User();
                    $user->setName($row['name']);
                    $user->setEmail($row['email']);
                    $user->setPassword('');
                    $user->setRoles($roles);
                    $provider->persist($user);
                    return null;
                })
                ->requireRole('ROLE_SUPER_ADMIN'),
        ]);
    }

    public function isGloballySearchable(): bool
    {
        return true;
    }

    public function configureGlobalSearchFields(): array
    {
        return ['name', 'email'];
    }

}
