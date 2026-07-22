<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
class Setting
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 7)]
    private string $brandColor = '#3b82f6';

    #[ORM\Column(type: Types::JSON)]
    private array $metadata = [];

    #[ORM\Column]
    private int $itemsPerPage = 10;

    #[ORM\Column(length: 2, nullable: true)]
    private ?string $country = 'FR';

    #[ORM\Column(length: 3, nullable: true)]
    private ?string $currency = 'EUR';

    #[ORM\Column(length: 10, nullable: true)]
    private ?string $language = 'fr';

    #[ORM\Column(length: 10, nullable: true)]
    private ?string $locale = 'fr';

    #[ORM\Column(length: 64, nullable: true)]
    private ?string $timezone = 'Europe/Paris';

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getBrandColor(): string
    {
        return $this->brandColor;
    }

    public function setBrandColor(string $brandColor): static
    {
        $this->brandColor = $brandColor;

        return $this;
    }

    public function getMetadata(): array
    {
        return $this->metadata;
    }

    public function setMetadata(array $metadata): static
    {
        $this->metadata = $metadata;

        return $this;
    }

    public function getItemsPerPage(): int
    {
        return $this->itemsPerPage;
    }

    public function setItemsPerPage(int $itemsPerPage): static
    {
        $this->itemsPerPage = $itemsPerPage;

        return $this;
    }

    public function getCountry(): ?string
    {
        return $this->country;
    }

    public function setCountry(?string $country): static
    {
        $this->country = $country;

        return $this;
    }

    public function getCurrency(): ?string
    {
        return $this->currency;
    }

    public function setCurrency(?string $currency): static
    {
        $this->currency = $currency;

        return $this;
    }

    public function getLanguage(): ?string
    {
        return $this->language;
    }

    public function setLanguage(?string $language): static
    {
        $this->language = $language;

        return $this;
    }

    public function getLocale(): ?string
    {
        return $this->locale;
    }

    public function setLocale(?string $locale): static
    {
        $this->locale = $locale;

        return $this;
    }

    public function getTimezone(): ?string
    {
        return $this->timezone;
    }

    public function setTimezone(?string $timezone): static
    {
        $this->timezone = $timezone;

        return $this;
    }

    public function __toString(): string
    {
        return 'App Settings';
    }
}
