<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Department;
use App\Entity\Employee;
use App\Entity\LeaveRequest;
use App\Entity\LeaveStatus;
use Doctrine\ORM\EntityManagerInterface;
use Sensiolabs\LumineAdminBundle\Attribute\AsDashboard;
use Sensiolabs\LumineAdminBundle\Dashboard\AbstractDashboard;
use Sensiolabs\LumineAdminBundle\Dashboard\Filter\DashboardFilter;
use Sensiolabs\LumineAdminBundle\Dashboard\Filter\DashboardFilters;
use Sensiolabs\LumineAdminBundle\Dashboard\Widget\StatsCard;
use Sensiolabs\LumineAdminBundle\Navigation\NavigationDashboard;
use Sensiolabs\LumineAdminBundle\Navigation\NavigationGroup;
use Sensiolabs\LumineAdminBundle\Navigation\NavigationSeparator;

#[AsDashboard(slug: 'hr', label: 'dashboard.hr.label', icon: 'heroicons:users')]
final class HrDashboard extends AbstractDashboard
{
    public function getTitle(): string
    {
        return 'dashboard_page.hr.title';
    }

    public function getSubtitle(): string
    {
        return 'dashboard_page.hr.subtitle';
    }

    public function configureFilters(): array
    {
        return [
            DashboardFilter::make('department')
                ->withLabel('dashboard.filter.department')
                ->withType('select')
                ->withOptions(function (EntityManagerInterface $em) {
                    $options = [];
                    foreach ($em->getRepository(Department::class)->findAll() as $department) {
                        $options[(string) $department->getId()] = $department->getName();
                    }

                    return $options;
                }),
        ];
    }

    public function configureWidgets(): array
    {
        return [
            StatsCard::make('dashboard.widget.departments')
                ->withIcon('building-office')
                ->withValue(fn ($em) => $em->getRepository(Department::class)->count([])),
            StatsCard::make('dashboard.widget.employees')
                ->withIcon('users')
                ->withValue(function ($em, ?DashboardFilters $filters) {
                    $qb = $em->getRepository(Employee::class)
                        ->createQueryBuilder('e')
                        ->select('COUNT(e.id)');
                    if ($filters?->has('department')) {
                        $qb->andWhere('e.department = :department')
                            ->setParameter('department', $filters->get('department'));
                    }

                    return (int) $qb->getQuery()->getSingleScalarResult();
                }),
            StatsCard::make('dashboard.widget.leave_pending')
                ->withIcon('clock')
                ->withValue(function ($em, ?DashboardFilters $filters) {
                    $qb = $em->getRepository(LeaveRequest::class)
                        ->createQueryBuilder('lr')
                        ->select('COUNT(lr.id)')
                        ->andWhere('lr.status = :status')
                        ->setParameter('status', LeaveStatus::Pending);
                    if ($filters?->has('department')) {
                        $qb->join('lr.employee', 'e')
                            ->andWhere('e.department = :department')
                            ->setParameter('department', $filters->get('department'));
                    }

                    return (int) $qb->getQuery()->getSingleScalarResult();
                }),
            StatsCard::make('dashboard.widget.leave_approved')
                ->withIcon('check-circle')
                ->withValue(function ($em, ?DashboardFilters $filters) {
                    $qb = $em->getRepository(LeaveRequest::class)
                        ->createQueryBuilder('lr')
                        ->select('COUNT(lr.id)')
                        ->andWhere('lr.status = :status')
                        ->setParameter('status', LeaveStatus::Approved);
                    if ($filters?->has('department')) {
                        $qb->join('lr.employee', 'e')
                            ->andWhere('e.department = :department')
                            ->setParameter('department', $filters->get('department'));
                    }

                    return (int) $qb->getQuery()->getSingleScalarResult();
                }),
            PendingLeaveRequestsWidget::class,
            RecentHiresWidget::class,
        ];
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::StatsCards,
            ShowcaseFeature::DashboardWidgets,
            ShowcaseFeature::DashboardFilters,
        );
    }

    public function configureNavigation(): array
    {
        return [
            NavigationGroup::make('nav.group.hr')
                ->setIcon('briefcase')
                ->collapsible()
                ->add(DepartmentResource::class)
                ->add(EmployeeResource::class)
                ->add(LeaveRequestResource::class),
            NavigationSeparator::make(),
            NavigationDashboard::make(AppDashboard::class, label: 'nav.link.ecommerce_dashboard'),
        ];
    }
}
