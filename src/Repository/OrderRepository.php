<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Order;
use App\Entity\OrderStatus;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Order>
 */
class OrderRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Order::class);
    }

    /**
     * Returns the total revenue for all delivered orders, formatted as a currency string.
     *
     * Uses DQL SUM(oi.unitPrice * oi.quantity) over delivered orders only.
     */
    public function getTotalRevenue(): string
    {
        $result = $this->getEntityManager()
            ->createQueryBuilder()
            ->select('SUM(oi.unitPrice * oi.quantity)')
            ->from(Order::class, 'o')
            ->join('o.items', 'oi')
            ->andWhere('o.status = :status')
            ->setParameter('status', OrderStatus::Delivered)
            ->getQuery()
            ->getSingleScalarResult();

        $total = (float) ($result ?? 0);

        return number_format($total, 2, ',', "\u{202F}") . "\u{00A0}€";
    }
}
