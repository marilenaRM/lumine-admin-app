<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminPage;
use Sensiolabs\LumineAdminBundle\Dashboard\DashboardRegistry;
use Sensiolabs\LumineAdminBundle\Page\AbstractAdminPage;
use Sensiolabs\LumineAdminBundle\Registry\ResourceRegistryInterface;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;

/**
 * Showcase index (BKL-243): lists every bundle capability demonstrated by the
 * demo application, grouped by category, each linking to the resource/dashboard
 * that illustrates it and to its documentation.
 *
 * The list is derived from the aggregated getShowcasedFeatures() of every
 * resource and dashboard (BKL-241/242), so labels and doc links stay defined
 * once in {@see ShowcaseFeature}.
 */
#[AsAdminPage(
    route: '/features',
    title: 'page.features.title',
    label: 'page.features.label',
    icon: 'sparkles',
    order: 10,
    group: 'nav.group.configuration',
    role: 'ROLE_ADMIN',
)]
final class FeaturesPage extends AbstractAdminPage
{
    public function __construct(
        private readonly ResourceRegistryInterface $resources,
        private readonly DashboardRegistry $dashboards,
        private readonly UrlGeneratorInterface $urlGenerator,
    ) {}

    public function getTemplate(): string
    {
        return 'admin/features.html.twig';
    }

    /**
     * @return array{categories: list<array{key: string, label: string, features: list<array{key: string, label: string, doc: string, demos: list<array{label: string, url: string}>}>}>}
     */
    public function getContext(): array
    {
        return ['categories' => $this->buildCategories()];
    }

    /**
     * @return list<array{key: string, label: string, features: list<array{key: string, label: string, doc: string, demos: list<array{label: string, url: string}>}>}>
     */
    private function buildCategories(): array
    {
        /** @var array<string, array{key: string, label: string, doc: string, category: string, demos: array<string, array{label: string, url: string}>}> $features */
        $features = [];

        foreach ($this->resources->all() as $resource) {
            $url = $this->urlGenerator->generate('admin_resource_list', ['resourceSlug' => $resource->getSlug()]);
            $this->collect($features, $resource->getShowcasedFeatures(), $resource->getLabel(), $url);
        }

        foreach ($this->dashboards->all() as $dashboard) {
            $slug = $dashboard->getSlug();
            $url = '' !== $slug
                ? $this->urlGenerator->generate('admin_dashboard_slug', ['slug' => $slug])
                : $this->urlGenerator->generate('admin_dashboard');
            $this->collect($features, $dashboard->getShowcasedFeatures(), $dashboard->getLabel(), $url);
        }

        $byCategory = [];
        foreach ($features as $feature) {
            $byCategory[$feature['category']][] = $feature;
        }

        $categories = [];
        foreach (ShowcaseFeature::CATEGORY_ORDER as $slug) {
            if (!isset($byCategory[$slug])) {
                continue;
            }

            $items = $byCategory[$slug];
            usort($items, static fn (array $a, array $b): int => strcmp($a['key'], $b['key']));

            $categories[] = [
                'key' => $slug,
                'label' => 'page.features.category.' . $slug,
                'features' => array_map(static fn (array $feature): array => [
                    'key' => $feature['key'],
                    'label' => $feature['label'],
                    'doc' => $feature['doc'],
                    'demos' => array_values($feature['demos']),
                ], $items),
            ];
        }

        return $categories;
    }

    /**
     * @param array<string, array{key: string, label: string, doc: string, category: string, demos: array<string, array{label: string, url: string}>}> $features
     * @param list<array{key: string, label: string, doc: string}>                                                                                     $descriptors
     */
    private function collect(array &$features, array $descriptors, string $demoLabel, string $demoUrl): void
    {
        foreach ($descriptors as $descriptor) {
            $key = $descriptor['key'];

            $feature = ShowcaseFeature::tryFrom($key);
            if (null === $feature) {
                // Descriptor key outside the App catalogue (e.g. a test fixture
                // or a custom descriptor); skip it from the index.
                continue;
            }

            if (!isset($features[$key])) {
                $features[$key] = [
                    'key' => $key,
                    'label' => $descriptor['label'],
                    'doc' => $descriptor['doc'],
                    'category' => $feature->category(),
                    'demos' => [],
                ];
            }

            $features[$key]['demos'][$demoUrl] = ['label' => $demoLabel, 'url' => $demoUrl];
        }
    }
}
