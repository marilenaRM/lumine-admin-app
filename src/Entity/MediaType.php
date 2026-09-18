<?php

declare(strict_types=1);

namespace App\Entity;

use Symfony\Contracts\Translation\TranslatableInterface;
use Symfony\Contracts\Translation\TranslatorInterface;

enum MediaType: string implements TranslatableInterface
{
    case Image    = 'image';
    case Document = 'document';
    case Video    = 'video';

    public function trans(TranslatorInterface $translator, ?string $locale = null): string
    {
        return $translator->trans('media.type.' . $this->value, [], null, $locale);
    }
}
