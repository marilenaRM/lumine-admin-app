<?php

declare(strict_types=1);

namespace App\Admin;

use App\Entity\LeaveRequest;
use App\Entity\LeaveStatus;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\QueryBuilder;
use Sensiolabs\LumineAdminBundle\Dashboard\Widget\AbstractTableWidget;
use Sensiolabs\LumineAdminBundle\Field\DateField;
use Sensiolabs\LumineAdminBundle\Field\EnumField;
use Sensiolabs\LumineAdminBundle\Field\TextField;

final class PendingLeaveRequestsWidget extends AbstractTableWidget
{
    public function getLabel(): string
    {
        return 'dashboard.widget.pending_leave_requests';
    }

    protected function configureResource(): string
    {
        return LeaveRequestResource::class;
    }

    protected function configureLimit(): int
    {
        return 5;
    }

    protected function configureQueryBuilder(QueryBuilder $qb, EntityManagerInterface $em): void
    {
        $qb->andWhere('e.status = :status')
            ->setParameter('status', LeaveStatus::Pending)
            ->orderBy('e.startDate', 'ASC');
    }

    public function configureColumns(): array
    {
        return [
            TextField::make('employee')->setLabel('leave_request.field.employee'),
            DateField::make('startDate')->setLabel('leave_request.field.start_date'),
            DateField::make('endDate')->setLabel('leave_request.field.end_date'),
            EnumField::forEnum('status', LeaveStatus::class)->setLabel('leave_request.field.status')
                ->colors([
                    'pending'  => 'yellow',
                    'approved' => 'green',
                    'rejected' => 'red',
                ]),
        ];
    }
}
