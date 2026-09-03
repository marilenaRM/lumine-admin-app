<?php

declare(strict_types=1);

namespace App\Admin;

use App\Entity\OrderStatus;
use LumineAdmin\Dashboard\Widget\AbstractTableWidget;
use LumineAdmin\Field\EnumField;
use LumineAdmin\Field\MoneyField;
use LumineAdmin\Field\TextField;

final class RecentOrdersWidget extends AbstractTableWidget
{
    public function getLabel(): string
    {
        return 'dashboard.widget.recent_orders';
    }

    protected function configureResource(): string
    {
        return OrderResource::class;
    }

    protected function configureLimit(): int
    {
        return 5;
    }

    public function configureColumns(): array
    {
        return [
            TextField::make('customer.name')->setLabel('order.field.customer'),
            MoneyField::make('total')->setLabel('order.field.total')->setCurrency('EUR'),
            EnumField::forEnum('status', OrderStatus::class)->setLabel('order.field.status'),
        ];
    }
}
