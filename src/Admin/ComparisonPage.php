<?php

declare(strict_types=1);

namespace App\Admin;

use Sensiolabs\LumineAdminBundle\Attribute\AsAdminPage;
use Sensiolabs\LumineAdminBundle\Page\AbstractAdminPage;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;

/**
 * Honest feature comparison against EasyAdminBundle 5.1.0 (BKL-251).
 *
 * The comparison matrix is a fixed, curated dataset (not derived from the
 * showcase registries) so both bundles' strengths and weaknesses can be
 * stated accurately, including the categories where EasyAdmin wins or ties.
 */
#[AsAdminPage(
    route: '/comparison',
    title: 'page.comparison.title',
    label: 'page.comparison.label',
    icon: 'squares-2x2',
    order: 11,
    group: 'nav.group.configuration',
    role: 'ROLE_ADMIN',
)]
final class ComparisonPage extends AbstractAdminPage
{
    public function __construct(
        private readonly UrlGeneratorInterface $urlGenerator,
    ) {}

    public function getTemplate(): string
    {
        return 'admin/comparison.html.twig';
    }

    /**
     * @return array{
     *     comparison_date: string,
     *     easyadmin_version: string,
     *     easyadmin_repo: string,
     *     categories: list<array{
     *         key: string,
     *         label: string,
     *         rows: list<array{
     *             aspect: string,
     *             lumine: string,
     *             easyadmin: string,
     *             advantage: 'lumine'|'easyadmin'|'tie',
     *             demo_url: string|null,
     *         }>,
     *     }>,
     * }
     */
    public function getContext(): array
    {
        return [
            'comparison_date' => '2026-07-08',
            'easyadmin_version' => '5.1.0',
            'easyadmin_repo' => 'https://github.com/EasyCorp/EasyAdminBundle',
            'categories' => $this->buildCategories(),
        ];
    }

    /**
     * @return list<array{
     *     key: string,
     *     label: string,
     *     rows: list<array{
     *         aspect: string,
     *         lumine: string,
     *         easyadmin: string,
     *         advantage: 'lumine'|'easyadmin'|'tie',
     *         demo_url: string|null,
     *     }>,
     * }>
     */
    private function buildCategories(): array
    {
        return [
            [
                'key' => 'stack',
                'label' => 'page.comparison.category.stack',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.php_symfony.aspect',
                        'lumine' => 'page.comparison.row.php_symfony.lumine',
                        'easyadmin' => 'page.comparison.row.php_symfony.easyadmin',
                        'advantage' => 'easyadmin',
                        'demo_url' => null,
                    ],
                    [
                        'aspect' => 'page.comparison.row.data_layer.aspect',
                        'lumine' => 'page.comparison.row.data_layer.lumine',
                        'easyadmin' => 'page.comparison.row.data_layer.easyadmin',
                        'advantage' => 'lumine',
                        'demo_url' => null,
                    ],
                    [
                        'aspect' => 'page.comparison.row.frontend.aspect',
                        'lumine' => 'page.comparison.row.frontend.lumine',
                        'easyadmin' => 'page.comparison.row.frontend.easyadmin',
                        'advantage' => 'tie',
                        'demo_url' => null,
                    ],
                ],
            ],
            [
                'key' => 'configuration',
                'label' => 'page.comparison.category.configuration',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.declaration.aspect',
                        'lumine' => 'page.comparison.row.declaration.lumine',
                        'easyadmin' => 'page.comparison.row.declaration.easyadmin',
                        'advantage' => 'tie',
                        'demo_url' => null,
                    ],
                    [
                        'aspect' => 'page.comparison.row.custom_pages.aspect',
                        'lumine' => 'page.comparison.row.custom_pages.lumine',
                        'easyadmin' => 'page.comparison.row.custom_pages.easyadmin',
                        'advantage' => 'tie',
                        'demo_url' => null,
                    ],
                ],
            ],
            [
                'key' => 'fields',
                'label' => 'page.comparison.category.fields',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.field_types.aspect',
                        'lumine' => 'page.comparison.row.field_types.lumine',
                        'easyadmin' => 'page.comparison.row.field_types.easyadmin',
                        'advantage' => 'lumine',
                        'demo_url' => null,
                    ],
                    [
                        'aspect' => 'page.comparison.row.field_capabilities.aspect',
                        'lumine' => 'page.comparison.row.field_capabilities.lumine',
                        'easyadmin' => 'page.comparison.row.field_capabilities.easyadmin',
                        'advantage' => 'lumine',
                        'demo_url' => null,
                    ],
                ],
            ],
            [
                'key' => 'forms',
                'label' => 'page.comparison.category.forms',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.layouts.aspect',
                        'lumine' => 'page.comparison.row.layouts.lumine',
                        'easyadmin' => 'page.comparison.row.layouts.easyadmin',
                        'advantage' => 'lumine',
                        'demo_url' => '/admin/product',
                    ],
                ],
            ],
            [
                'key' => 'lists',
                'label' => 'page.comparison.category.lists',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.tables.aspect',
                        'lumine' => 'page.comparison.row.tables.lumine',
                        'easyadmin' => 'page.comparison.row.tables.easyadmin',
                        'advantage' => 'lumine',
                        'demo_url' => '/admin/product',
                    ],
                ],
            ],
            [
                'key' => 'filters',
                'label' => 'page.comparison.category.filters',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.filter_types.aspect',
                        'lumine' => 'page.comparison.row.filter_types.lumine',
                        'easyadmin' => 'page.comparison.row.filter_types.easyadmin',
                        'advantage' => 'tie',
                        'demo_url' => null,
                    ],
                ],
            ],
            [
                'key' => 'actions',
                'label' => 'page.comparison.category.actions',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.action_palette.aspect',
                        'lumine' => 'page.comparison.row.action_palette.lumine',
                        'easyadmin' => 'page.comparison.row.action_palette.easyadmin',
                        'advantage' => 'lumine',
                        'demo_url' => '/admin/product',
                    ],
                ],
            ],
            [
                'key' => 'import_export',
                'label' => 'page.comparison.category.import_export',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.import_export.aspect',
                        'lumine' => 'page.comparison.row.import_export.lumine',
                        'easyadmin' => 'page.comparison.row.import_export.easyadmin',
                        'advantage' => 'lumine',
                        'demo_url' => '/admin/product',
                    ],
                ],
            ],
            [
                'key' => 'detail',
                'label' => 'page.comparison.category.detail',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.infolist.aspect',
                        'lumine' => 'page.comparison.row.infolist.lumine',
                        'easyadmin' => 'page.comparison.row.infolist.easyadmin',
                        'advantage' => 'lumine',
                        'demo_url' => '/admin/product',
                    ],
                ],
            ],
            [
                'key' => 'relations',
                'label' => 'page.comparison.category.relations',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.relations.aspect',
                        'lumine' => 'page.comparison.row.relations.lumine',
                        'easyadmin' => 'page.comparison.row.relations.easyadmin',
                        'advantage' => 'lumine',
                        'demo_url' => '/admin/order',
                    ],
                ],
            ],
            [
                'key' => 'dashboards',
                'label' => 'page.comparison.category.dashboards',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.widgets.aspect',
                        'lumine' => 'page.comparison.row.widgets.lumine',
                        'easyadmin' => 'page.comparison.row.widgets.easyadmin',
                        'advantage' => 'lumine',
                        'demo_url' => $this->urlGenerator->generate('admin_dashboard_slug', ['slug' => 'ecommerce']),
                    ],
                ],
            ],
            [
                'key' => 'search',
                'label' => 'page.comparison.category.search',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.search_scope.aspect',
                        'lumine' => 'page.comparison.row.search_scope.lumine',
                        'easyadmin' => 'page.comparison.row.search_scope.easyadmin',
                        'advantage' => 'lumine',
                        'demo_url' => '/admin',
                    ],
                ],
            ],
            [
                'key' => 'security',
                'label' => 'page.comparison.category.security',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.permissions.aspect',
                        'lumine' => 'page.comparison.row.permissions.lumine',
                        'easyadmin' => 'page.comparison.row.permissions.easyadmin',
                        'advantage' => 'tie',
                        'demo_url' => null,
                    ],
                ],
            ],
            [
                'key' => 'lifecycle',
                'label' => 'page.comparison.category.lifecycle',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.soft_delete.aspect',
                        'lumine' => 'page.comparison.row.soft_delete.lumine',
                        'easyadmin' => 'page.comparison.row.soft_delete.easyadmin',
                        'advantage' => 'lumine',
                        'demo_url' => '/admin/order',
                    ],
                ],
            ],
            [
                'key' => 'ux',
                'label' => 'page.comparison.category.ux',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.theme.aspect',
                        'lumine' => 'page.comparison.row.theme.lumine',
                        'easyadmin' => 'page.comparison.row.theme.easyadmin',
                        'advantage' => 'tie',
                        'demo_url' => null,
                    ],
                ],
            ],
            [
                'key' => 'i18n',
                'label' => 'page.comparison.category.i18n',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.locales.aspect',
                        'lumine' => 'page.comparison.row.locales.lumine',
                        'easyadmin' => 'page.comparison.row.locales.easyadmin',
                        'advantage' => 'easyadmin',
                        'demo_url' => null,
                    ],
                ],
            ],
            [
                'key' => 'ecosystem',
                'label' => 'page.comparison.category.ecosystem',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.maturity.aspect',
                        'lumine' => 'page.comparison.row.maturity.lumine',
                        'easyadmin' => 'page.comparison.row.maturity.easyadmin',
                        'advantage' => 'easyadmin',
                        'demo_url' => null,
                    ],
                ],
            ],
            [
                'key' => 'tests',
                'label' => 'page.comparison.category.tests',
                'rows' => [
                    [
                        'aspect' => 'page.comparison.row.tooling.aspect',
                        'lumine' => 'page.comparison.row.tooling.lumine',
                        'easyadmin' => 'page.comparison.row.tooling.easyadmin',
                        'advantage' => 'tie',
                        'demo_url' => null,
                    ],
                ],
            ],
        ];
    }
}
