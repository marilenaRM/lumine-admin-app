<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Article;
use App\Entity\ArticleStatus;
use Doctrine\ORM\QueryBuilder;
use Sensiolabs\LumineAdminBundle\DataProvider\DataProviderInterface;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Action\ActionGroup;
use Sensiolabs\LumineAdminBundle\Action\ActionGroupCollection;
use Sensiolabs\LumineAdminBundle\Action\BulkAction;
use Sensiolabs\LumineAdminBundle\Action\RowAction;
use Sensiolabs\LumineAdminBundle\Action\BulkActionCollection;
use Sensiolabs\LumineAdminBundle\Action\BulkDeleteAction;
use Sensiolabs\LumineAdminBundle\Action\BulkForceDeleteAction;
use Sensiolabs\LumineAdminBundle\Action\CreateAction;
use Sensiolabs\LumineAdminBundle\Action\DeleteAction;
use Sensiolabs\LumineAdminBundle\Action\EditAction;
use Sensiolabs\LumineAdminBundle\Action\ForceDeleteAction;
use Sensiolabs\LumineAdminBundle\Action\ExportAction;
use Sensiolabs\LumineAdminBundle\Action\LinkAction;
use Sensiolabs\LumineAdminBundle\Action\ShowAction;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use Sensiolabs\LumineAdminBundle\Field\ArrayField;
use Sensiolabs\LumineAdminBundle\Field\BooleanField;
use Sensiolabs\LumineAdminBundle\Field\Callout;
use Sensiolabs\LumineAdminBundle\Field\ChoiceField;
use Sensiolabs\LumineAdminBundle\Field\CodeEditorField;
use Sensiolabs\LumineAdminBundle\Field\CollectionField;
use Sensiolabs\LumineAdminBundle\Field\TagsField;
use Sensiolabs\LumineAdminBundle\Field\DateTimeField;
use Sensiolabs\LumineAdminBundle\Field\EnumField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\ImageField;
use Sensiolabs\LumineAdminBundle\Field\NumberField;
use Sensiolabs\LumineAdminBundle\Field\SlugField;
use Sensiolabs\LumineAdminBundle\Field\Tabs;
use Sensiolabs\LumineAdminBundle\Field\RichTextField;
use Sensiolabs\LumineAdminBundle\Field\TextField;
use Sensiolabs\LumineAdminBundle\Filter\DateRangeFilter;
use Sensiolabs\LumineAdminBundle\Filter\FilterCollection;
use Sensiolabs\LumineAdminBundle\Filter\FilterLayout;
use Sensiolabs\LumineAdminBundle\Filter\SelectFilter;
use Sensiolabs\LumineAdminBundle\Filter\TernaryFilter;
use Sensiolabs\LumineAdminBundle\Filter\TextFilter;
use Sensiolabs\LumineAdminBundle\Infolist\BadgeEntry;
use Sensiolabs\LumineAdminBundle\Infolist\IconEntry;
use Sensiolabs\LumineAdminBundle\Infolist\ImageEntry;
use Sensiolabs\LumineAdminBundle\Infolist\Infolist;
use Sensiolabs\LumineAdminBundle\Infolist\KeyValueEntry;
use Sensiolabs\LumineAdminBundle\Infolist\MediaEntry;
use Sensiolabs\LumineAdminBundle\Infolist\RepeatableEntry;
use Sensiolabs\LumineAdminBundle\Infolist\RichTextEntry;
use Sensiolabs\LumineAdminBundle\Infolist\Section as InfolistSection;
use Sensiolabs\LumineAdminBundle\Infolist\TableEntry;
use Sensiolabs\LumineAdminBundle\Infolist\TextEntry;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;
use Sensiolabs\LumineAdminBundle\TableTab\TableTab;
use Sensiolabs\LumineAdminBundle\TableTab\TableTabCollection;
use Symfony\Component\Form\Extension\Core\Type\TextType;

#[AsAdminResource(label: 'resource.article.label', icon: 'document-text', order: 10)]
final class ArticleResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return Article::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::FormTabs,
            ShowcaseFeature::RichText,
            ShowcaseFeature::SlugField,
            ShowcaseFeature::CollectionField,
            ShowcaseFeature::TagsField,
            ShowcaseFeature::Infolist,
            ShowcaseFeature::TableTabs,
            ShowcaseFeature::ActionGroups,
            ShowcaseFeature::ForceDelete,
            ShowcaseFeature::RelationManager,
            ShowcaseFeature::CodeEditorField,
            ShowcaseFeature::ArrayField,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            Tabs::make()
                ->tab('article.tab.content', [
                    Callout::make('article.callout.content_guidelines')
                        ->withTitle('article.callout.content_guidelines_title')
                        ->withVariant('info'),
                    TextField::make('title')
                        ->setLabel('article.field.title')
                        ->setSortable()
                        ->setSearchable(),
                    RichTextField::make('content')
                        ->setLabel('article.field.content')
                        ->withToolbar(['bold', 'italic', 'underline', 'insertOrderedList', 'insertUnorderedList'])
                        ->hideOnIndex(),
                    CodeEditorField::make('codeSnippet')
                        ->setLabel('article.field.code_snippet')
                        ->withLanguage(CodeEditorField::LANG_JAVASCRIPT)
                        ->withHelp('Optional code example embedded in the article.')
                        ->hideOnIndex(),
                    CollectionField::forType('takeaways', TextType::class)
                        ->setLabel('article.field.key_points')
                        ->setEntryOptions(['label' => false])
                        ->hideOnIndex(),
                    ImageField::make('coverImage')
                        ->setLabel('article.field.cover_image')
                        ->setUploadDir('uploads/images')
                        ->setDeleteOrphans()
                        ->setThumbnailWidth(64)
                        ->setThumbnailHeight(64)
                        ->hideOnDetail(),
                ])
                ->tab('article.tab.publication', [
                    Callout::make('article.callout.archive_warning')
                        ->withTitle('article.callout.archive_warning_title')
                        ->withVariant('warning'),
                    EnumField::forEnum('status', ArticleStatus::class)
                        ->setLabel('article.field.status')
                        ->setSortable()
                        ->colors([
                            'draft'     => 'gray',
                            'published' => 'green',
                            'archived'  => 'red',
                        ]),
                    DateTimeField::make('publishedAt')
                        ->setLabel('article.field.published_at')
                        ->setFormat('d M Y H:i')
                        ->setSortable()
                        ->hideOnIndex(),
                    BooleanField::make('featured')
                        ->setLabel('article.field.featured')
                        ->withHelp('Pinned articles appear at the top of the listing page.')
                        ->hideOnIndex(),
                    ChoiceField::make('priority')
                        ->setLabel('article.field.priority')
                        ->setChoices(['article.priority.low' => 'low', 'article.priority.medium' => 'medium', 'article.priority.high' => 'high'])
                        ->expanded()
                        ->badge()
                        ->hideOnIndex(),
                    ChoiceField::make('distributionChannels')
                        ->setLabel('article.field.channels')
                        ->setChoices(['article.channel.website' => 'web', 'article.channel.newsletter' => 'newsletter', 'article.channel.social_media' => 'social'])
                        ->expanded()
                        ->multiple()
                        ->hideOnIndex(),
                ])
                ->tab('article.tab.metadata', [
                    SlugField::make('slug')
                        ->setLabel('article.field.slug')
                        ->generatedFrom('title')
                        ->withHelp('Auto-generated from the title. Edit only if you need a custom URL.')
                        ->hideOnIndex(),
                    NumberField::make('viewCount')
                        ->setLabel('article.field.views')
                        ->setSortable()
                        ->summarize()
                        ->color(fn (mixed $value): string => (int) $value >= 1000 ? 'green' : 'gray')
                        ->hideWhen(fn ($security): bool => !$security->isGranted('ROLE_SUPER_ADMIN')),
                    TagsField::make('keywords')
                        ->setLabel('article.field.keywords')
                        ->hideOnIndex(),
                    ArrayField::make('relatedTopics')
                        ->setLabel('article.field.related_topics')
                        ->withHelp('Broader subject areas this article relates to.')
                        ->hideOnIndex(),
                ]),
        ]);
    }

    public function configureInfolist(): ?Infolist
    {
        return Infolist::make([
            InfolistSection::make('article.detail.overview', [
                TextEntry::make('title')->label('article.field.title')->columnSpan(2),
                BadgeEntry::make('status')
                    ->label('article.field.status')
                    ->formatStateUsing(static fn (ArticleStatus $status): string => $status->value)
                    ->colors(['draft' => 'gray', 'published' => 'green', 'archived' => 'red']),
                IconEntry::make('featured')
                    ->label('article.field.featured')
                    ->formatStateUsing(static fn (bool $featured): string => $featured ? 'Featured' : 'Standard')
                    ->icons(['Featured' => 'star', 'Standard' => 'document'])
                    ->color(static fn (string $state): string => 'Featured' === $state ? 'yellow' : 'gray'),
                ImageEntry::make('coverImage')
                    ->label('article.field.cover_image')
                    ->placeholder('article.detail.no_cover')
                    ->urlUsing(static fn (?string $filename): ?string => null === $filename ? null : '/uploads/images/' . $filename)
                    ->alt(static fn (?string $filename): string => $filename ?? '')
                    ->width(160)
                    ->height(96),
                MediaEntry::make('coverImage')
                    ->label('article.detail.cover_download')
                    ->placeholder('article.detail.no_cover')
                    ->type('download')
                    ->urlUsing(static fn (?string $filename): ?string => null === $filename ? null : '/uploads/images/' . $filename),
                RichTextEntry::make('content')
                    ->label('article.field.content')
                    ->placeholder('article.detail.no_content')
                    ->columnSpan(2),
            ])->description('article.detail.overview_description')->columns(2),
            InfolistSection::make('article.detail.structured_data', [
                KeyValueEntry::make('keywords')
                    ->label('article.field.keywords')
                    ->stateUsing(static fn (Article $article): array => array_combine($article->getKeywords(), $article->getKeywords()) ?: []),
                RepeatableEntry::make('takeaways')
                    ->label('article.field.key_points')
                    ->schema([TextEntry::make('value')->label('article.detail.item')]),
                TableEntry::make('comments')
                    ->label('article.detail.comments')
                    ->columns([
                        TextEntry::make('author')->label('comment.field.author'),
                        TextEntry::make('content')->label('comment.field.content'),
                        TextEntry::make('createdAt')->label('comment.field.created_at'),
                    ])
                    ->columnSpan(2),
            ])->columns(2),
        ]);
    }

    public function configureFilters(): FilterCollection
    {
        return FilterCollection::make([
            TextFilter::make('title')->setLabel('article.filter.title'),
            TernaryFilter::make('featured')
                ->setLabel('article.filter.featured')
                ->withTrueLabel('article.filter.featured_yes')
                ->withFalseLabel('article.filter.featured_no'),
            SelectFilter::make('status')
                ->setLabel('article.filter.status')
                ->options(ArticleStatus::class)
                ->multiple(),
            DateRangeFilter::make('publishedAt')->setLabel('article.filter.published_between'),
        ]);
    }

    public function getFilterLayout(): FilterLayout
    {
        return FilterLayout::AboveContent;
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            CreateAction::make(),
            ShowAction::make(),
            EditAction::make(),
            DeleteAction::make(),
            ForceDeleteAction::make(),
            ExportAction::make(),
            LinkAction::make()
                ->withLabel('article.action.view_symfony_blog')
                ->withUrl('https://symfony.com/blog'),
        ]);
    }

    public function configureTableTabs(): TableTabCollection
    {
        return TableTabCollection::make([
            TableTab::make('all', 'table_tab.all')
                ->withOrder(0),
            TableTab::make('draft', 'article.tab_scope.draft')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0].'.status = :tab_status')
                       ->setParameter('tab_status', ArticleStatus::Draft);
                })
                ->withOrder(1)
                ->withBadge(),
            TableTab::make('published', 'article.tab_scope.published')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0].'.status = :tab_status')
                       ->setParameter('tab_status', ArticleStatus::Published);
                })
                ->withOrder(2)
                ->withBadge(),
            TableTab::make('archived', 'article.tab_scope.archived')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0].'.status = :tab_status')
                       ->setParameter('tab_status', ArticleStatus::Archived);
                })
                ->withOrder(3),
        ]);
    }

    public function isGloballySearchable(): bool
    {
        return true;
    }

    public function configureGlobalSearchFields(): array
    {
        return ['title', 'content'];
    }

    public function getEntityIdentifier(object $entity): string|int
    {
        return $entity->getSlug() ?? $entity->getId();
    }

    public function findDataItem(int|string $id): ?object
    {
        return $this->em->getRepository($this->getEntityClass())->findOneBy(['slug' => $id])
            ?? $this->em->getRepository($this->getEntityClass())->find($id);
    }

    public function configureRelationManagers(): array
    {
        return [ArticleCommentsRelationManager::class];
    }

    public function configureActionGroups(): ActionGroupCollection
    {
        return ActionGroupCollection::make([
            ActionGroup::make('more')
                ->setLabel('More')
                ->setIcon('ellipsis-horizontal')
                ->setColor('gray')
                ->setOrder(10)
                ->add(RowAction::make('duplicate')->setLabel('Duplicate')->setIcon('document-duplicate')->setRoute('admin_resource_list', fn ($e) => ['resourceSlug' => 'article'])->disabledWhen(fn (Article $article): bool => ArticleStatus::Archived === $article->getStatus()))
                ->add(RowAction::make('preview')->setLabel('Preview')->setIcon('eye')->setRoute('admin_resource_show', fn ($e) => ['resourceSlug' => 'article', 'id' => $e->getId()])->visibleWhen(fn (Article $article): bool => ArticleStatus::Archived !== $article->getStatus())),
        ]);
    }

    public function configureBulkActions(): BulkActionCollection
    {
        return BulkActionCollection::make([
            BulkDeleteAction::make(),
            BulkForceDeleteAction::make(),
            BulkAction::make(
                'publish',
                function (array $ids, DataProviderInterface $dataProvider): void {
                    $now = new \DateTimeImmutable();
                    foreach ($ids as $id) {
                        $article = $dataProvider->findOne(Article::class, $id);
                        if (!$article instanceof Article) {
                            continue;
                        }
                        $article->setStatus(ArticleStatus::Published);
                        if ($article->getPublishedAt() === null) {
                            $article->setPublishedAt($now);
                        }
                    }
                    $dataProvider->flush();
                }
            )
                ->setLabel('article.action.publish')
                ->setIcon('check')
                ->requireRole('ROLE_SUPER_ADMIN'),
        ]);
    }
}
