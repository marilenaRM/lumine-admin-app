<?php

declare(strict_types=1);

namespace App\Admin\Field;

use Sensiolabs\LumineAdminBundle\Field\AbstractField;
use Symfony\Component\Form\Extension\Core\Type\MoneyType;

final class ProductPriceField extends AbstractField
{
    public function getFormType(): string
    {
        return MoneyType::class;
    }

    public function renderValue(mixed $value): string
    {
        if (!is_array($value)) {
            return '<span class="text-ink-400">-</span>';
        }

        $price = $this->formatEuro((string) ($value['price'] ?? '0.00'));
        $originalPrice = $value['originalPrice'] ?? null;
        $discountPercent = $value['discountPercent'] ?? null;

        if ($originalPrice === null || $discountPercent === null) {
            return sprintf('<span class="font-mono">%s</span>', $price);
        }

        $oldPrice = $this->formatEuro((string) $originalPrice);
        $discount = htmlspecialchars(sprintf('-%d%%', (int) $discountPercent), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        return sprintf(
            '<div class="flex flex-col items-start gap-1"><div class="flex items-baseline gap-2"><span class="font-mono text-ink-400 line-through">%s</span><span class="rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">%s</span></div><span class="font-mono font-semibold text-ink-900 dark:text-white">%s</span></div>',
            $oldPrice,
            $discount,
            $price,
        );
    }

    private function formatEuro(string $value): string
    {
        $amount = str_replace(' ', '&nbsp;', number_format((float) $value, 2, ',', ' '));

        return $amount . '&nbsp;&euro;';
    }
}
