<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\ArticleRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use Sensiolabs\LumineAdminBundle\SoftDelete\SoftDeletableInterface;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity(repositoryClass: ArticleRepository::class)]
class Article implements SoftDeletableInterface
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 200)]
    #[Assert\NotBlank]
    private string $title = '';

    #[ORM\Column(type: 'text', nullable: true)]
    private ?string $content = null;

    #[ORM\Column(type: 'string', enumType: ArticleStatus::class)]
    private ArticleStatus $status = ArticleStatus::Draft;

    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $publishedAt = null;

    #[ORM\Column]
    private int $viewCount = 0;

    #[ORM\Column]
    private bool $featured = false;

    #[ORM\Column(length: 20)]
    private string $priority = 'medium';

    #[ORM\Column(length: 200, nullable: true)]
    private ?string $coverImage = null;

    #[ORM\Column(length: 255, nullable: true, unique: true)]
    private ?string $slug = null;

    #[ORM\Column(type: 'simple_array', nullable: true)]
    private array $keywords = [];

    #[ORM\Column(type: 'simple_array', nullable: true)]
    private array $takeaways = [];

    #[ORM\Column(type: 'simple_array', nullable: true)]
    private array $distributionChannels = [];

    #[ORM\Column(type: 'simple_array', nullable: true)]
    private array $relatedTopics = [];

    #[ORM\Column(type: 'text', nullable: true)]
    private ?string $codeSnippet = null;

    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $deletedAt = null;

    /** @var Collection<int, Comment> */
    #[ORM\OneToMany(targetEntity: Comment::class, mappedBy: 'article', cascade: ['persist', 'remove'], orphanRemoval: true)]
    private Collection $comments;

    public function __construct()
    {
        $this->comments = new ArrayCollection();
    }

    public function getId(): ?int { return $this->id; }

    public function getTitle(): string { return $this->title; }
    public function setTitle(string $title): static { $this->title = $title; return $this; }

    public function getContent(): ?string { return $this->content; }
    public function setContent(?string $content): static { $this->content = $content; return $this; }

    public function getStatus(): ArticleStatus { return $this->status; }
    public function setStatus(ArticleStatus $status): static { $this->status = $status; return $this; }

    public function getPublishedAt(): ?\DateTimeImmutable { return $this->publishedAt; }
    public function setPublishedAt(?\DateTimeImmutable $publishedAt): static { $this->publishedAt = $publishedAt; return $this; }

    public function getViewCount(): int { return $this->viewCount; }
    public function setViewCount(int $viewCount): static { $this->viewCount = $viewCount; return $this; }

    public function isFeatured(): bool { return $this->featured; }
    public function setFeatured(bool $featured): static { $this->featured = $featured; return $this; }

    public function getPriority(): string { return $this->priority; }
    public function setPriority(string $priority): static { $this->priority = $priority; return $this; }

    public function getCoverImage(): ?string { return $this->coverImage; }
    public function setCoverImage(?string $coverImage): static { $this->coverImage = $coverImage; return $this; }

    public function getSlug(): ?string { return $this->slug; }
    public function setSlug(?string $slug): static { $this->slug = $slug; return $this; }

    public function getKeywords(): array { return $this->keywords; }
    public function setKeywords(array $keywords): static { $this->keywords = $keywords; return $this; }

    public function getTakeaways(): array { return $this->takeaways; }
    public function setTakeaways(array $takeaways): static { $this->takeaways = $takeaways; return $this; }

    public function getDistributionChannels(): array { return $this->distributionChannels; }
    public function setDistributionChannels(array $distributionChannels): static { $this->distributionChannels = $distributionChannels; return $this; }

    public function getRelatedTopics(): array { return $this->relatedTopics; }
    public function setRelatedTopics(array $relatedTopics): static { $this->relatedTopics = $relatedTopics; return $this; }

    public function getCodeSnippet(): ?string { return $this->codeSnippet; }
    public function setCodeSnippet(?string $codeSnippet): static { $this->codeSnippet = $codeSnippet; return $this; }

    public function getDeletedAt(): ?\DateTimeImmutable { return $this->deletedAt; }
    public function setDeletedAt(?\DateTimeImmutable $deletedAt): static { $this->deletedAt = $deletedAt; return $this; }

    /** @return Collection<int, Comment> */
    public function getComments(): Collection
    {
        return $this->comments;
    }

    public function addComment(Comment $comment): static
    {
        if (!$this->comments->contains($comment)) {
            $this->comments->add($comment);
            $comment->setArticle($this);
        }
        return $this;
    }

    public function removeComment(Comment $comment): static
    {
        if ($this->comments->removeElement($comment)) {
            if ($comment->getArticle() === $this) {
                $comment->setArticle(null);
            }
        }
        return $this;
    }
}
