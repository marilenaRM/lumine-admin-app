<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'quote')]
class Quote
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 50)]
    private string $billingType = '';

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2, nullable: true)]
    private ?string $dailyRate = null;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2, nullable: true)]
    private ?string $monthlySalary = null;

    #[ORM\Column]
    private int $daysRequested = 1;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2, nullable: true)]
    private ?string $amount = null;

    #[ORM\Column]
    private float $taxRate = 20.0;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2, nullable: true)]
    private ?string $totalAmount = null;

    public function getId(): ?int { return $this->id; }

    public function getBillingType(): string { return $this->billingType; }
    public function setBillingType(string $billingType): static { $this->billingType = $billingType; return $this; }

    public function getDailyRate(): ?string { return $this->dailyRate; }
    public function setDailyRate(?string $dailyRate): static { $this->dailyRate = $dailyRate; return $this; }

    public function getMonthlySalary(): ?string { return $this->monthlySalary; }
    public function setMonthlySalary(?string $monthlySalary): static { $this->monthlySalary = $monthlySalary; return $this; }

    public function getDaysRequested(): int { return $this->daysRequested; }
    public function setDaysRequested(int $daysRequested): static { $this->daysRequested = $daysRequested; return $this; }

    public function getAmount(): ?string { return $this->amount; }
    public function setAmount(?string $amount): static { $this->amount = $amount; return $this; }

    public function getTaxRate(): float { return $this->taxRate; }
    public function setTaxRate(float $taxRate): static { $this->taxRate = $taxRate; return $this; }

    public function getTotalAmount(): ?string { return $this->totalAmount; }
    public function setTotalAmount(?string $totalAmount): static { $this->totalAmount = $totalAmount; return $this; }
}
