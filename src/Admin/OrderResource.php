<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Order;
use App\Entity\OrderStatus;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\QueryBuilder;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Action\ActionGroup;
use Sensiolabs\LumineAdminBundle\Action\ActionGroupCollection;
use Sensiolabs\LumineAdminBundle\DataProvider\DataProviderInterface;
use Sensiolabs\LumineAdminBundle\Action\CreateAction;
use Sensiolabs\LumineAdminBundle\Dashboard\Widget\StatsCard;
use Sensiolabs\LumineAdminBundle\Filter\FilterCollection;
use Sensiolabs\LumineAdminBundle\Filter\TextFilter;
use Sensiolabs\LumineAdminBundle\Action\DeleteAction;
use Sensiolabs\LumineAdminBundle\Action\EditAction;
use Sensiolabs\LumineAdminBundle\Action\ExportAction;
use Sensiolabs\LumineAdminBundle\Action\ModalAction;
use Sensiolabs\LumineAdminBundle\Action\ReplicateAction;
use Sensiolabs\LumineAdminBundle\Action\ModalActionCollection;
use Sensiolabs\LumineAdminBundle\Action\RowAction;
use Sensiolabs\LumineAdminBundle\Action\ShowAction;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use App\Form\OrderItemType;
use Sensiolabs\LumineAdminBundle\Field\DateTimeField;
use Sensiolabs\LumineAdminBundle\Field\EnumField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\RelationField;
use Sensiolabs\LumineAdminBundle\Field\RepeaterField;
use Sensiolabs\LumineAdminBundle\Field\TextareaField;
use Sensiolabs\LumineAdminBundle\Field\Wizard;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;
use Sensiolabs\LumineAdminBundle\Resource\ResourceListState;
use Sensiolabs\LumineAdminBundle\Table\TableGroup;
use Sensiolabs\LumineAdminBundle\Table\TableGroupCollection;
use Sensiolabs\LumineAdminBundle\TableTab\TableTab;
use Sensiolabs\LumineAdminBundle\TableTab\TableTabCollection;

#[AsAdminResource(label: 'resource.order.label', icon: 'shopping-cart', order: 15)]
final class OrderResource extends AbstractResource
{
    public function __construct()
    {
        parent::__construct();
        // BKL-182: switch to $this->mercure('order/updates') once symfony/mercure-bundle is installed.
        $this->poll(30_000);
    }

    public function getEntityClass(): string
    {
        return Order::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::Wizard,
            ShowcaseFeature::RepeaterField,
            ShowcaseFeature::TableTabs,
            ShowcaseFeature::TableGroups,
            ShowcaseFeature::StatsCards,
            ShowcaseFeature::Polling,
            ShowcaseFeature::ModalAction,
            ShowcaseFeature::BadgeIcons,
            ShowcaseFeature::RelationManager,
            ShowcaseFeature::ActionGroups,
            ShowcaseFeature::ActionLifecycle,
            ShowcaseFeature::Notifications,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            Wizard::make()
                ->step('order.step.customer', [
                    RelationField::forEntity('customer', User::class, 'name')
                        ->groupable(),
                    EnumField::forEnum('status', OrderStatus::class)
                        ->colors([
                            'pending'   => 'yellow',
                            'confirmed' => 'blue',
                            'shipped'   => 'purple',
                            'delivered' => 'green',
                            'cancelled' => 'red',
                        ])
                        ->icons([
                            'pending'   => 'tabler:clock',
                            'confirmed' => 'tabler:circle-check',
                            'shipped'   => 'tabler:truck',
                            'delivered' => 'tabler:check',
                            'cancelled' => 'tabler:x',
                        ])
                        ->groupable(),
                ])
                ->step('order.step.information', [
                    DateTimeField::make('createdAt')
                        ->setLabel('order.field.date')
                        ->setSortable()
                        ->readOnlyWhen(fn() => true)
                        ->groupable(),
                ])
                ->step('order.step.items', [
                    RepeaterField::forType('items', OrderItemType::class)
                        ->allowAdd()
                        ->allowDelete()
                        ->withReorder()
                        ->withColumns([
                            'product' => 'order_item.field.product',
                            'quantity' => 'order_item.field.quantity',
                            'unitPrice' => 'order_item.field.unit_price',
                        ])
                        ->withTotal(),
                ]),
        ]);
    }

    public function configureFilters(): FilterCollection
    {
        return FilterCollection::make([
            TextFilter::make('customerName')
                ->withField('customer.name')
                ->setLabel('order.filter.customer_name'),
        ]);
    }

    public function configureListWidgets(): array
    {
        return [
            StatsCard::make('order.widget.total')
                ->withIcon('shopping-bag')
                ->withDescription('order.widget.filtered_description')
                ->withValue(function (EntityManagerInterface $em, ResourceListState $state): int {
                    $qb = $this->buildFilteredQueryBuilder($em, $this->configureFields(), $state->toCriteria());
                    $alias = $qb->getRootAliases()[0];

                    return (int) $qb->select(sprintf('COUNT(%s)', $alias))
                        ->resetDQLPart('orderBy')
                        ->getQuery()
                        ->getSingleScalarResult();
                }),
            StatsCard::make('order.widget.open')
                ->withIcon('clock')
                ->withDescription('order.widget.filtered_description')
                ->withValue(function (EntityManagerInterface $em, ResourceListState $state): int {
                    $qb = $this->buildFilteredQueryBuilder($em, $this->configureFields(), $state->toCriteria());
                    $alias = $qb->getRootAliases()[0];

                    return (int) $qb->select(sprintf('COUNT(%s)', $alias))
                        ->andWhere(sprintf('%s.status NOT IN (:list_widget_terminal_statuses)', $alias))
                        ->setParameter('list_widget_terminal_statuses', [OrderStatus::Delivered, OrderStatus::Cancelled])
                        ->resetDQLPart('orderBy')
                        ->getQuery()
                        ->getSingleScalarResult();
                }),
            StatsCard::make('order.widget.average_total')
                ->withIcon('currency-euro')
                ->withDescription('order.widget.filtered_description')
                ->withValue(function (EntityManagerInterface $em, ResourceListState $state): string {
                    $qb = $this->buildFilteredQueryBuilder($em, $this->configureFields(), $state->toCriteria());
                    $alias = $qb->getRootAliases()[0];
                    $average = $qb->select(sprintf('SUM(oi.unitPrice * oi.quantity) / COUNT(DISTINCT %s)', $alias))
                        ->innerJoin(sprintf('%s.items', $alias), 'oi')
                        ->resetDQLPart('orderBy')
                        ->getQuery()
                        ->getSingleScalarResult();

                    return sprintf('€%.2f', (float) $average);
                }),
        ];
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            CreateAction::make()->withShortcut('alt+n'),
            ShowAction::make(),
            EditAction::make(),
            ReplicateAction::make(),
            DeleteAction::make(),
            ExportAction::make()->withTooltip('order.action.export_tooltip'),
        ]);
    }

    public function configureModalActions(): ModalActionCollection
    {
        return ModalActionCollection::make([
            $this->cancelOrderAction(),
        ]);
    }

    private function cancelOrderAction(): ModalAction
    {
        return ModalAction::make('cancelOrder')
            ->setLabel('order.action.cancel_order')
            ->setIcon('x-circle')
            ->form([
                TextareaField::make('reason')->setLabel('order.field.cancel_reason'),
            ])
            ->visibleWhen(fn (Order $record): bool => OrderStatus::Cancelled !== $record->getStatus())
            ->disabledWhen(fn (Order $record): bool => \in_array($record->getStatus(), [OrderStatus::Shipped, OrderStatus::Delivered], true))
            ->requiresConfirmation()
            ->before(fn (Order $record) => $this->logger?->info('Order #{id} is about to be cancelled.', ['id' => $record->getId()]))
            ->handle(fn (object $record, array $data, DataProviderInterface $dataProvider) => $record->cancel($data['reason']))
            ->after(function (Order $record): void {
                // Defensive re-check rather than assuming the handler succeeded: keeps this
                // hook idempotent if the action is ever replayed or reordered.
                if (OrderStatus::Cancelled === $record->getStatus()) {
                    $this->logger?->info('Order #{id} was cancelled.', ['id' => $record->getId()]);
                }
            })
            ->withBadge(fn (): int => $this->countPendingOrders())
            ->withBadgeColor('yellow')
            ->requireRole('ROLE_SUPER_ADMIN')
            ->withTooltip('order.action.cancel_order_tooltip');
    }

    private function countPendingOrders(): int
    {
        if (null === $this->em) {
            return 0;
        }

        return (int) $this->em->createQueryBuilder()
            ->select('COUNT(o.id)')
            ->from(Order::class, 'o')
            ->andWhere('o.status = :status')
            ->setParameter('status', OrderStatus::Pending)
            ->getQuery()
            ->getSingleScalarResult();
    }

    public function configureActionGroups(): ActionGroupCollection
    {
        return ActionGroupCollection::make([
            ActionGroup::make('more')
                ->setLabel('order.action_group.more')
                ->setIcon('ellipsis-horizontal')
                ->setOrder(10)
                ->add(RowAction::make('viewInvoice')->setLabel('order.action.view_invoice')->setIcon('document-text')->setRoute('admin_resource_show', fn (Order $e): array => ['resourceSlug' => 'order', 'id' => $e->getId()]))
                ->withPrimaryAction($this->cancelOrderAction()),
        ]);
    }

    public function configureTableGroups(): TableGroupCollection
    {
        return TableGroupCollection::make([
            TableGroup::make('createdAt')->withLabel('order.group.order_date'),
            TableGroup::make('status')->withLabel('order.group.status'),
        ]);
    }

    public function configureTableTabs(): TableTabCollection
    {
        return TableTabCollection::make([
            TableTab::make('all', 'table_tab.all'),
            TableTab::make('pending', 'order.tab_scope.pending')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0] . '.status = :tab_status')
                       ->setParameter('tab_status', OrderStatus::Pending);
                })
                ->withBadge(),
            TableTab::make('confirmed', 'order.tab_scope.confirmed')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0] . '.status = :tab_status')
                       ->setParameter('tab_status', OrderStatus::Confirmed);
                }),
            TableTab::make('shipped', 'order.tab_scope.shipped')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0] . '.status = :tab_status')
                       ->setParameter('tab_status', OrderStatus::Shipped);
                }),
            TableTab::make('delivered', 'order.tab_scope.delivered')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0] . '.status = :tab_status')
                       ->setParameter('tab_status', OrderStatus::Delivered);
                }),
            TableTab::make('cancelled', 'order.tab_scope.cancelled')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0] . '.status = :tab_status')
                       ->setParameter('tab_status', OrderStatus::Cancelled);
                }),
        ]);
    }

    public function configureRelationManagers(): array
    {
        return [OrderItemRelationManager::class];
    }

    public function configureReplicateFields(): array
    {
        return ['items'];
    }
}
