<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\User;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\ActionPlacement;
use LumineAdmin\Action\CreateAction;
use LumineAdmin\Action\DeleteAction;
use LumineAdmin\Action\EditAction;
use LumineAdmin\Action\ImportAction;
use LumineAdmin\Action\ShowAction;
use LumineAdmin\Attribute\AsAdminResource;
use LumineAdmin\Field\AvatarField;
use LumineAdmin\Field\BooleanField;
use LumineAdmin\Field\DateTimeField;
use LumineAdmin\Field\EmailField;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\HiddenField;
use LumineAdmin\Field\IdField;
use LumineAdmin\Field\PasswordField;
use LumineAdmin\Field\StackedColumn;
use LumineAdmin\Field\Tabs;
use LumineAdmin\Field\TelephoneField;
use LumineAdmin\Field\TextField;
use LumineAdmin\Field\UrlField;
use LumineAdmin\Resource\AbstractResource;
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
                        ->setLabel('user.field.email')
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
                ->withLabel('user.action.import')
                ->withColumns(['name', 'email', 'roles'])
                ->withHandler(function (array $row, \LumineAdmin\DataProvider\DataProviderInterface $provider): string|TranslatableMessage|null {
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
