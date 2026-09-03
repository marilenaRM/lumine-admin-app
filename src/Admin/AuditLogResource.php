<?php

declare(strict_types=1);

namespace App\Admin;

use App\Entity\AdminAuditLog;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\ShowAction;
use LumineAdmin\Attribute\AsAdminResource;
use LumineAdmin\Field\DateTimeField;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\TextField;
use LumineAdmin\Resource\AbstractResource;

#[AsAdminResource(label: 'resource.audit_log.label', slug: 'auditlog', icon: 'clipboard-document-list', order: 99)]
final class AuditLogResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return AdminAuditLog::class;
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('action')
                ->setLabel('audit_log.field.action')
                ->setSortable(),
            TextField::make('resource')
                ->setLabel('audit_log.field.resource')
                ->setSortable()
                ->setSearchable(),
            TextField::make('entityClass')
                ->setLabel('audit_log.field.entity_class')
                ->setSearchable(),
            TextField::make('entityId')
                ->setLabel('audit_log.field.entity_id'),
            TextField::make('user')
                ->setLabel('audit_log.field.user')
                ->setSortable()
                ->setSearchable(),
            DateTimeField::make('createdAt')
                ->setLabel('audit_log.field.created_at')
                ->setSortable()
                ->readOnlyWhen(fn () => true),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            ShowAction::make(),
        ]);
    }
}
