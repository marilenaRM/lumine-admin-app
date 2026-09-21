<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\RecentOrdersWidget;
use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Article;
use App\Entity\ArticleStatus;
use App\Entity\Media;
use App\Entity\Order;
use App\Entity\OrderStatus;
use App\Entity\Product;
use App\Entity\User;
use LumineAdmin\Dashboard\AbstractDashboard;
use LumineAdmin\Dashboard\Filter\DashboardFilter;
use LumineAdmin\Dashboard\Filter\DashboardFilters;
use LumineAdmin\Dashboard\Widget\BarChart;
use LumineAdmin\Dashboard\Widget\LineChart;
use LumineAdmin\Dashboard\Widget\PieChart;
use LumineAdmin\Dashboard\Widget\StatsCard;
use LumineAdmin\Navigation\NavigationGroup;
use LumineAdmin\Navigation\NavigationLink;
use LumineAdmin\Navigation\NavigationSeparator;
use App\Admin\DepartmentResource;
use App\Admin\EmployeeResource;
use App\Admin\LeaveRequestResource;
use LumineAdmin\Attribute\AsDashboard;
use Symfony\Contracts\Translation\TranslatorInterface;

#[AsDashboard(slug: 'ecommerce', label: 'dashboard.ecommerce.label', icon: 'heroicons:shopping-cart', default: true)]
final class AppDashboard extends AbstractDashboard
{
    public function __construct(private readonly TranslatorInterface $translator) {}

    public function getTitle(): string
    {
        return 'dashboard_page.ecommerce.title';
    }

    public function getSubtitle(): string
    {
        return 'dashboard_page.ecommerce.subtitle';
    }

    public function configureFilters(): array
    {
        return [
            DashboardFilter::make('start_date')
                ->withLabel('dashboard.filter.start_date')
                ->withType('date'),
            DashboardFilter::make('end_date')
                ->withLabel('dashboard.filter.end_date')
                ->withType('date'),
            DashboardFilter::make('order_status')
                ->withLabel('dashboard.filter.order_status')
                ->withType('select')
                ->withOptions(OrderStatus::class),
        ];
    }

    public function configureWidgets(): array
    {
        return [
            // --- Filter-aware Shop stats ---
            StatsCard::make('dashboard.widget.total_orders')
                ->withIcon('shopping-cart')
                ->withValue(function ($em, ?DashboardFilters $filters) {
                    $qb = $em->getRepository(Order::class)
                        ->createQueryBuilder('o')
                        ->select('COUNT(o.id)');
                    if ($filters?->has('start_date')) {
                        $qb->andWhere('o.createdAt >= :start')
                            ->setParameter('start', new \DateTimeImmutable($filters->get('start_date')));
                    }
                    if ($filters?->has('end_date')) {
                        $qb->andWhere('o.createdAt <= :end')
                            ->setParameter('end', new \DateTimeImmutable($filters->get('end_date') . ' 23:59:59'));
                    }
                    if ($filters?->has('order_status')) {
                        $qb->andWhere('o.status = :status')
                            ->setParameter('status', OrderStatus::from($filters->get('order_status')));
                    }
                    return (int) $qb->getQuery()->getSingleScalarResult();
                }),
            StatsCard::make('dashboard.widget.delivered_orders')
                ->withIcon('check-circle')
                ->withTrend(12.5)
                ->withValue(function ($em, ?DashboardFilters $filters) {
                    $qb = $em->getRepository(Order::class)
                        ->createQueryBuilder('o')
                        ->select('COUNT(o.id)')
                        ->andWhere('o.status = :status')
                        ->setParameter('status', OrderStatus::Delivered);
                    if ($filters?->has('start_date')) {
                        $qb->andWhere('o.createdAt >= :start')
                            ->setParameter('start', new \DateTimeImmutable($filters->get('start_date')));
                    }
                    if ($filters?->has('end_date')) {
                        $qb->andWhere('o.createdAt <= :end')
                            ->setParameter('end', new \DateTimeImmutable($filters->get('end_date') . ' 23:59:59'));
                    }
                    return (int) $qb->getQuery()->getSingleScalarResult();
                }),
            StatsCard::make('dashboard.widget.pending_orders')
                ->withIcon('clock')
                ->withValue(function ($em, ?DashboardFilters $filters) {
                    $qb = $em->getRepository(Order::class)
                        ->createQueryBuilder('o')
                        ->select('COUNT(o.id)')
                        ->andWhere('o.status = :status')
                        ->setParameter('status', OrderStatus::Pending);
                    if ($filters?->has('start_date')) {
                        $qb->andWhere('o.createdAt >= :start')
                            ->setParameter('start', new \DateTimeImmutable($filters->get('start_date')));
                    }
                    if ($filters?->has('end_date')) {
                        $qb->andWhere('o.createdAt <= :end')
                            ->setParameter('end', new \DateTimeImmutable($filters->get('end_date') . ' 23:59:59'));
                    }
                    return (int) $qb->getQuery()->getSingleScalarResult();
                }),
            StatsCard::make('dashboard.widget.products_in_catalogue')
                ->withIcon('shopping-bag')
                ->withDescription('dashboard.widget.products_description')
                ->withValue(fn($em) => $em->getRepository(Product::class)->count([])),

            // --- Pre-existing widgets ---
            StatsCard::make('dashboard.widget.users')
                ->withValue(fn($em) => $em->getRepository(User::class)->count([]))
                ->withIcon('users'),
            StatsCard::make('dashboard.widget.published_articles')
                ->withValue(fn($em) => $em->getRepository(Article::class)->count(['status' => ArticleStatus::Published]))
                ->withIcon('document-text'),
            StatsCard::make('dashboard.widget.media')
                ->withValue(fn($em) => $em->getRepository(Media::class)->count([]))
                ->withIcon('photo'),
            LineChart::make('dashboard.chart.articles_by_month')
                ->withData(fn($em) => $em->getRepository(Article::class)->countByMonth(12))
                ->withColors(['#6366f1']),
            PieChart::make('dashboard.chart.articles_by_status')
                ->withData(function ($em): array {
                    $counts = [];
                    foreach ($em->getRepository(Article::class)->countByStatus() as $value => $total) {
                        $counts[ArticleStatus::from($value)->trans($this->translator)] = $total;
                    }
                    return $counts;
                })
                ->withColors(['#94a3b8', '#6366f1', '#64748b']),
            PieChart::make('dashboard.chart.products_in_stock')
                ->withData(fn($em) => [
                    $this->translator->trans('dashboard.chart.products_in_stock.in_stock') => $em->getRepository(Product::class)->count(['inStock' => true]),
                    $this->translator->trans('dashboard.chart.products_in_stock.out_of_stock') => $em->getRepository(Product::class)->count(['inStock' => false]),
                ])
                ->withColors(['#10b981', '#f43f5e']),
            BarChart::make('dashboard.chart.orders_by_status')
                ->withData(function ($em): array {
                    // Declaration order (Pending → Cancelled): the colours below are positional.
                    $counts = [];
                    foreach (OrderStatus::cases() as $status) {
                        $counts[$status->trans($this->translator)] = $em->getRepository(Order::class)->count(['status' => $status]);
                    }
                    return $counts;
                })
                ->withColors(['#f59e0b', '#3b82f6', '#8b5cf6', '#10b981', '#f43f5e']),
            PieChart::make('dashboard.chart.user_roles')
                ->withData([
                    $this->translator->trans('dashboard.chart.user_roles.admin') => 3,
                    $this->translator->trans('dashboard.chart.user_roles.editor') => 12,
                    $this->translator->trans('dashboard.chart.user_roles.viewer') => 27,
                ])
                ->withColors(['#6366f1', '#06b6d4', '#a3e635']),
            new RecentOrdersWidget(),
            // Class-string: resolved from the container with autowired dependencies (BKL-222)
            ServiceAwareWidget::class,
        ];
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::StatsCards,
            ShowcaseFeature::DashboardCharts,
            ShowcaseFeature::ServiceWidget,
            ShowcaseFeature::DashboardFilters,
        );
    }

    public function configureNavigation(): array
    {
        return [
            NavigationGroup::make('nav.group.catalog')
                ->setIcon('package')
                ->collapsible()
                ->add(ProductResource::class)
                ->add(CategoryResource::class)
                ->add(TagResource::class),
            NavigationGroup::make('nav.group.orders')
                ->setIcon('shopping-cart')
                ->collapsible()
                ->add(OrderResource::class),
            NavigationGroup::make('nav.group.content')
                ->setIcon('document-text')
                ->collapsible()
                ->add(ArticleResource::class)
                ->add(NoteResource::class),
            NavigationGroup::make('nav.group.users')
                ->setIcon('users')
                ->collapsible()
                ->add(UserResource::class),
            NavigationGroup::make('nav.group.media')
                ->setIcon('photo')
                ->collapsible()
                ->add(MediaResource::class),
            NavigationGroup::make('nav.group.hr')
                ->setIcon('briefcase')
                ->collapsible()
                ->add(DepartmentResource::class)
                ->add(EmployeeResource::class)
                ->add(LeaveRequestResource::class),
            NavigationGroup::make('nav.group.configuration')
                ->setIcon('cog')
                ->collapsible()
                ->add(SettingsResource::class),
            NavigationSeparator::make(),
            NavigationLink::make('nav.link.documentation', 'https://symfony.com/doc/current/index.html'),
        ];
    }
}
