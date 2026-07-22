<?php

declare(strict_types=1);

namespace App\Admin;

use Doctrine\ORM\EntityManagerInterface;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminPage;
use Sensiolabs\LumineAdminBundle\Page\AbstractAdminPage;
use Sensiolabs\LumineAdminBundle\Registry\ResourceRegistry;

#[AsAdminPage(
    route: '/shop',
    title: 'page.shop.title',
    label: 'page.shop.label',
    icon: 'shopping-bag',
    order: 1,
    group: 'nav.group.catalog',
)]
final class ShopClusterPage extends AbstractAdminPage
{
    /** @var list<class-string> */
    private const RESOURCE_CLASSES = [
        ProductResource::class,
        OrderResource::class,
        CategoryResource::class,
        TagResource::class,
    ];

    public function __construct(
        private readonly ResourceRegistry $registry,
        private readonly EntityManagerInterface $em,
    ) {}

    public function getTemplate(): string
    {
        return 'admin/shop_cluster.html.twig';
    }

    /** @return array<string, mixed> */
    public function getContext(): array
    {
        $resources = [];
        foreach (self::RESOURCE_CLASSES as $class) {
            $resource = $this->registry->getByClass($class);
            if ($resource === null) {
                continue;
            }

            $resources[] = [
                'label' => $resource->getLabel(),
                'icon' => $resource->getIcon(),
                'slug' => $resource->getSlug(),
                'count' => $this->em->getRepository($resource->getEntityClass())->count([]),
            ];
        }

        return ['resources' => $resources];
    }
}
