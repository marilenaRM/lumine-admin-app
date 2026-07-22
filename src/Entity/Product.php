<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity]
class Product
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\ManyToOne(targetEntity: Category::class, inversedBy: 'products')]
    private ?Category $category = null;

    #[ORM\Column(length: 200)]
    #[Assert\NotBlank]
    private string $name = '';

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2)]
    private string $price = '0.00';

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2, nullable: true)]
    private ?string $originalPrice = null;

    #[ORM\Column(nullable: true)]
    private ?int $discountPercent = null;

    #[ORM\Column(type: 'text', nullable: true)]
    private ?string $description = null;

    #[ORM\Column(length: 200, nullable: true)]
    private ?string $coverImage = null;

    #[ORM\Column]
    private bool $inStock = true;

    #[ORM\Column]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: 'text', nullable: true)]
    private ?string $mediaFiles = null;

    /** @var Collection<int, Tag> */
    #[ORM\ManyToMany(targetEntity: Tag::class, inversedBy: 'products')]
    private Collection $tags;

    public function __construct()
    {
        $this->createdAt = new \DateTimeImmutable();
        $this->tags = new ArrayCollection();
    }

    public function __toString(): string { return $this->name; }

    public function getId(): ?int { return $this->id; }
    public function getName(): string { return $this->name; }
    public function applyDiscount(int $percent): void
    {
        if ($percent < 1 || $percent > 100) {
            throw new \InvalidArgumentException('Le pourcentage doit être entre 1 et 100.');
        }
        $this->originalPrice = $this->price;
        $this->discountPercent = $percent;
        $this->price = number_format((float) $this->price * (1 - $percent / 100), 2, '.', '');
    }

    public function setName(string $name): static { $this->name = $name; return $this; }
    public function getPrice(): string { return $this->price; }
    public function setPrice(string $price): static
    {
        $this->price = $price;
        $this->originalPrice = null;
        $this->discountPercent = null;

        return $this;
    }
    public function getOriginalPrice(): ?string { return $this->originalPrice; }
    public function getDiscountPercent(): ?int { return $this->discountPercent; }
    /** @return array{price: string, originalPrice: ?string, discountPercent: ?int} */
    public function getPriceListing(): array
    {
        return [
            'price' => $this->price,
            'originalPrice' => $this->originalPrice,
            'discountPercent' => $this->discountPercent,
        ];
    }
    public function getDescription(): ?string { return $this->description; }
    public function setDescription(?string $description): static { $this->description = $description; return $this; }
    public function getCoverImage(): ?string { return $this->coverImage; }
    public function setCoverImage(?string $coverImage): static { $this->coverImage = $coverImage; return $this; }
    public function isInStock(): bool { return $this->inStock; }
    public function setInStock(bool $inStock): static { $this->inStock = $inStock; return $this; }
    public function getCreatedAt(): \DateTimeImmutable { return $this->createdAt; }
    public function getCategory(): ?Category { return $this->category; }
    public function setCategory(?Category $category): static { $this->category = $category; return $this; }

    /** @return Collection<int, Tag> */
    public function getTags(): Collection { return $this->tags; }

    public function addTag(Tag $tag): static
    {
        if (!$this->tags->contains($tag)) {
            $this->tags->add($tag);
        }
        return $this;
    }

    public function removeTag(Tag $tag): static
    {
        $this->tags->removeElement($tag);
        return $this;
    }

    public function getMediaFiles(): ?array
    {
        if ($this->mediaFiles === null) {
            return null;
        }

        return json_decode($this->mediaFiles, true) ?: [];
    }

    public function setMediaFiles(?array $mediaFiles): static
    {
        $this->mediaFiles = $mediaFiles === null ? null : json_encode($mediaFiles);

        return $this;
    }
}
