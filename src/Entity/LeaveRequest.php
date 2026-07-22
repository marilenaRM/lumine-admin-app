<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'leave_request')]
class LeaveRequest
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(type: 'date_immutable')]
    private \DateTimeImmutable $startDate;

    #[ORM\Column(type: 'date_immutable')]
    private \DateTimeImmutable $endDate;

    #[ORM\Column(type: 'text')]
    private string $reason = '';

    #[ORM\Column(type: 'string', enumType: LeaveStatus::class)]
    private LeaveStatus $status = LeaveStatus::Pending;

    #[ORM\ManyToOne(targetEntity: Employee::class)]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private Employee $employee;

    public function __construct()
    {
        $this->startDate = new \DateTimeImmutable();
        $this->endDate = new \DateTimeImmutable();
    }

    public function __toString(): string
    {
        return isset($this->employee) ? $this->employee->getLastName() . ' — ' . $this->startDate->format('Y-m-d') : '';
    }

    public function getId(): ?int { return $this->id; }

    public function getStartDate(): \DateTimeImmutable { return $this->startDate; }
    public function setStartDate(\DateTimeImmutable $startDate): static { $this->startDate = $startDate; return $this; }

    public function getEndDate(): \DateTimeImmutable { return $this->endDate; }
    public function setEndDate(\DateTimeImmutable $endDate): static { $this->endDate = $endDate; return $this; }

    public function getReason(): string { return $this->reason; }
    public function setReason(string $reason): static { $this->reason = $reason; return $this; }

    public function getStatus(): LeaveStatus { return $this->status; }
    public function setStatus(LeaveStatus $status): static { $this->status = $status; return $this; }

    public function getEmployee(): Employee { return $this->employee; }
    public function setEmployee(Employee $employee): static { $this->employee = $employee; return $this; }
}
