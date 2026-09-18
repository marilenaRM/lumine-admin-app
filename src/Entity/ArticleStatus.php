<?php

declare(strict_types=1);

namespace App\Entity;

use Symfony\Contracts\Translation\TranslatableInterface;
use Symfony\Contracts\Translation\TranslatorInterface;

enum ArticleStatus: string implements TranslatableInterface
{
    case Draft = 'draft';
    case Published = 'published';
    case Archived = 'archived';

    public function trans(TranslatorInterface $translator, ?string $locale = null): string
    {
        return $translator->trans('article.status.' . $this->value, [], null, $locale);
    }
}
