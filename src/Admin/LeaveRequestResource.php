<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Employee;
use App\Entity\LeaveRequest;
use App\Entity\LeaveStatus;
use Doctrine\ORM\QueryBuilder;
use Sensiolabs\LumineAdminBundle\DataProvider\DataProviderInterface;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Action\CreateAction;
use Sensiolabs\LumineAdminBundle\Action\DeleteAction;
use Sensiolabs\LumineAdminBundle\Action\EditAction;
use Sensiolabs\LumineAdminBundle\Action\ModalAction;
use Sensiolabs\LumineAdminBundle\Action\ModalActionCollection;
use Sensiolabs\LumineAdminBundle\Action\ShowAction;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use Sensiolabs\LumineAdminBundle\Field\DateField;
use Sensiolabs\LumineAdminBundle\Field\EnumField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\RelationField;
use Sensiolabs\LumineAdminBundle\Field\TextareaField;
use Sensiolabs\LumineAdminBundle\Filter\FilterCollection;
use Sensiolabs\LumineAdminBundle\Filter\SelectFilter;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;
use Sensiolabs\LumineAdminBundle\TableTab\TableTab;
use Sensiolabs\LumineAdminBundle\TableTab\TableTabCollection;

#[AsAdminResource(label: 'resource.leave_request.label', icon: 'clock', slug: 'leave-request', order: 22)]
final class LeaveRequestResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return LeaveRequest::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::EnumColors,
            ShowcaseFeature::ModalAction,
            ShowcaseFeature::Filters,
            ShowcaseFeature::TableTabs,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            RelationField::forEntity('employee', Employee::class, 'lastName'),
            DateField::make('startDate')
                ->setSortable(),
            DateField::make('endDate')
                ->setSortable(),
            TextareaField::make('reason')
                ->hideOnIndex(),
            EnumField::forEnum('status', LeaveStatus::class)
                ->colors([
                    'pending'  => 'yellow',
                    'approved' => 'green',
                    'rejected' => 'red',
                ]),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            CreateAction::make(),
            ShowAction::make(),
            EditAction::make(),
            DeleteAction::make(),
        ]);
    }

    public function configureModalActions(): ModalActionCollection
    {
        return ModalActionCollection::make([
            ModalAction::make('approve')
                ->setLabel('leave_request.action.approve')
                ->setIcon('check-circle')
                ->visibleWhen(fn (LeaveRequest $record): bool => LeaveStatus::Approved !== $record->getStatus())
                ->handle(fn (object $record, array $data, DataProviderInterface $dataProvider) => $record->setStatus(LeaveStatus::Approved)),
            ModalAction::make('reject')
                ->setLabel('leave_request.action.reject')
                ->setIcon('x-circle')
                ->visibleWhen(fn (LeaveRequest $record): bool => LeaveStatus::Rejected !== $record->getStatus())
                ->handle(fn (object $record, array $data, DataProviderInterface $dataProvider) => $record->setStatus(LeaveStatus::Rejected)),
        ]);
    }

    public function configureFilters(): FilterCollection
    {
        return FilterCollection::make([
            SelectFilter::make('status')
                ->options(LeaveStatus::class),
        ]);
    }

    public function configureTableTabs(): TableTabCollection
    {
        return TableTabCollection::make([
            TableTab::make('all', 'table_tab.all'),
            TableTab::make('pending', 'leave_request.tab_scope.pending')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0] . '.status = :tab_status')
                       ->setParameter('tab_status', LeaveStatus::Pending);
                })
                ->withBadge(),
            TableTab::make('approved', 'leave_request.tab_scope.approved')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0] . '.status = :tab_status')
                       ->setParameter('tab_status', LeaveStatus::Approved);
                }),
            TableTab::make('rejected', 'leave_request.tab_scope.rejected')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0] . '.status = :tab_status')
                       ->setParameter('tab_status', LeaveStatus::Rejected);
                }),
        ]);
    }

    public function isGloballySearchable(): bool
    {
        return false;
    }
}
