<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Article;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Article>
 */
class ArticleRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Article::class);
    }

    /**
     * Returns published article count per month for the last N months.
     * Uses raw SQL with TO_CHAR (PostgreSQL).
     *
     * @return array<string, int> e.g. ['Jan' => 5, 'Feb' => 3, ...]
     */
    public function countByMonth(int $months = 12): array
    {
        $rows = $this->getEntityManager()->getConnection()->executeQuery(
            <<<'SQL'
            SELECT TO_CHAR(published_at, 'Mon') AS month_label,
                   TO_CHAR(published_at, 'YYYY-MM') AS month_sort,
                   COUNT(id) AS total
            FROM article
            WHERE published_at IS NOT NULL
              AND published_at >= :since
            GROUP BY month_label, month_sort
            ORDER BY month_sort ASC
            SQL,
            ['since' => (new \DateTimeImmutable("-{$months} months"))->format('Y-m-d')],
        )->fetchAllAssociative();

        $counts = [];
        foreach ($rows as $row) {
            $counts[ucfirst(strtolower($row['month_label']))] = (int) $row['total'];
        }

        return $counts;
    }

    /**
     * Returns the article count per status, keyed by the ArticleStatus backing
     * value; translating the keys is left to the caller.
     *
     * @return array<string, int> e.g. ['draft' => 40, 'published' => 40, 'archived' => 20]
     */
    public function countByStatus(): array
    {
        $results = $this->createQueryBuilder('a')
            ->select('a.status, COUNT(a.id) AS total')
            ->groupBy('a.status')
            ->getQuery()
            ->getResult();

        $counts = [];
        foreach ($results as $row) {
            $counts[$row['status']->value] = (int) $row['total'];
        }

        return $counts;
    }
}
