<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Media;
use App\Entity\MediaType;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\DataProvider\DataProviderInterface;
use Sensiolabs\LumineAdminBundle\Action\BulkAction;
use Sensiolabs\LumineAdminBundle\Action\BulkActionCollection;
use Sensiolabs\LumineAdminBundle\Action\BulkDeleteAction;
use Sensiolabs\LumineAdminBundle\Action\CreateAction;
use Sensiolabs\LumineAdminBundle\Action\DeleteAction;
use Sensiolabs\LumineAdminBundle\Action\EditAction;
use Sensiolabs\LumineAdminBundle\Action\ShowAction;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use Sensiolabs\LumineAdminBundle\Field\DateTimeField;
use Sensiolabs\LumineAdminBundle\Field\EnumField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\FileField;
use Sensiolabs\LumineAdminBundle\Field\ImageField;
use Sensiolabs\LumineAdminBundle\Field\TextField;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

#[AsAdminResource(label: 'resource.media.label', icon: 'photo', order: 25)]
final class MediaResource extends AbstractResource
{
    private const string UPLOAD_DIR_IMAGES    = 'uploads/media';
    private const string UPLOAD_DIR_DOCUMENTS = 'uploads/documents';

    public function __construct(
        #[Autowire('%kernel.project_dir%')]
        private readonly string $projectDir,
    ) {
        parent::__construct();
    }

    public function getEntityClass(): string
    {
        return Media::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::MediaField,
            ShowcaseFeature::FileField,
            ShowcaseFeature::EnumColors,
            ShowcaseFeature::BulkDelete,
            ShowcaseFeature::BulkAction,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            TextField::make('name')
                ->setLabel('media.field.name')
                ->setSortable()
                ->setSearchable(),
            EnumField::forEnum('type', MediaType::class)
                ->setLabel('media.field.type')
                ->setSortable()
                ->colors([
                    'image'    => 'blue',
                    'document' => 'yellow',
                    'video'    => 'purple',
                ]),
            ImageField::make('filePath')
                ->setLabel('media.field.image')
                ->setUploadDir(self::UPLOAD_DIR_IMAGES)
                ->setDeleteOrphans()
                ->setThumbnailWidth(40)
                ->setThumbnailHeight(40)
                ->setAllowedMimeTypes(['image/jpeg', 'image/png', 'image/webp'])
                ->setMaxSize('5M'),
            FileField::make('document')
                ->setLabel('media.field.document')
                ->setUploadDir(self::UPLOAD_DIR_DOCUMENTS)
                ->setDeleteOrphans()
                ->setAllowedMimeTypes(['application/pdf', 'application/zip'])
                ->hideOnIndex(),
            DateTimeField::make('createdAt')
                ->setLabel('media.field.created_at')
                ->setSortable()
                ->hideOnForm(),
        ]);
    }

    public function configureActions(): ActionCollection
    {
        return ActionCollection::make([
            CreateAction::make(),
            ShowAction::make(),
            EditAction::make(),
            DeleteAction::make(),
        ]);
    }

    public function configureBulkActions(): BulkActionCollection
    {
        return BulkActionCollection::make([
            BulkDeleteAction::make(),
            BulkAction::make(
                'delete_files',
                function (array $ids, DataProviderInterface $dataProvider): void {
                    foreach ($ids as $id) {
                        $media = $dataProvider->findOne(Media::class, $id);
                        if (!$media instanceof Media) {
                            continue;
                        }
                        $pairs = [
                            [$media->getFilePath(), $this->projectDir . '/public/' . self::UPLOAD_DIR_IMAGES . '/'],
                            [$media->getDocument(), $this->projectDir . '/public/' . self::UPLOAD_DIR_DOCUMENTS . '/'],
                        ];
                        foreach ($pairs as [$filename, $dir]) {
                            if ($filename !== null && is_file($dir . $filename)) {
                                unlink($dir . $filename);
                            }
                        }
                        $media->setFilePath(null);
                        $media->setDocument(null);
                        $media->setMimeType(null);
                        $media->setFileSize(null);
                    }
                    $dataProvider->flush();
                }
            )
                ->setLabel('media.action.delete_files')
                ->setIcon('trash')
                ->requireRole('ROLE_SUPER_ADMIN'),
        ]);
    }
}
