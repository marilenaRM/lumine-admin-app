<?php

declare(strict_types=1);

namespace App\Admin;

use App\Entity\AdminAuditLog;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Action\ShowAction;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use Sensiolabs\LumineAdminBundle\Field\DateTimeField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\TextField;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;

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
