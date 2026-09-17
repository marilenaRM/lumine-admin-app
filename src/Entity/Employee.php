<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity]
#[ORM\Table(name: 'employee')]
class Employee
{
    /**
     * Validation group holding the salary constraints. Only a user shown the
     * salary input can satisfy them, so EmployeeResource::configureFormOptions()
     * activates the group for that user alone (BKL-317).
     */
    public const string SALARY_VALIDATION_GROUP = 'salary';

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 80)]
    #[Assert\NotBlank]
    #[Assert\Length(max: 80)]
    private string $firstName = '';

    #[ORM\Column(length: 80)]
    #[Assert\NotBlank]
    #[Assert\Length(max: 80)]
    private string $lastName = '';

    #[ORM\Column(length: 180, unique: true)]
    #[Assert\NotBlank]
    #[Assert\Email]
    private string $email = '';

    #[ORM\Column(type: 'date_immutable')]
    #[Assert\NotNull]
    private \DateTimeImmutable $hireDate;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2)]
    #[Assert\NotBlank(groups: [self::SALARY_VALIDATION_GROUP])]
    #[Assert\GreaterThan(0, groups: [self::SALARY_VALIDATION_GROUP])]
    private string $salary = '0.00';

    /**
     * Hour-granular start of the employee's working day.
     *
     * Nullable on purpose: admin forms are rendered with `novalidate`, so an
     * emptied time input reaches the data mapper as null. On a non-nullable
     * property the accessor would raise before validation runs, turning a blank
     * input into a 500 instead of a form error.
     */
    #[ORM\Column(type: 'time_immutable', nullable: true)]
    private ?\DateTimeImmutable $workdayStartTime = null;

    #[ORM\Column]
    private bool $isActive = true;

    #[ORM\ManyToOne(targetEntity: Department::class)]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private Department $department;

    public function __construct()
    {
        $this->hireDate = new \DateTimeImmutable();
    }

    public function __toString(): string
    {
        return $this->firstName . ' ' . $this->lastName;
    }

    public function getId(): ?int { return $this->id; }

    public function getFirstName(): string { return $this->firstName; }
    public function setFirstName(string $firstName): static { $this->firstName = $firstName; return $this; }

    public function getLastName(): string { return $this->lastName; }
    public function setLastName(string $lastName): static { $this->lastName = $lastName; return $this; }

    public function getEmail(): string { return $this->email; }
    public function setEmail(string $email): static { $this->email = $email; return $this; }

    public function getHireDate(): \DateTimeImmutable { return $this->hireDate; }
    public function setHireDate(\DateTimeImmutable $hireDate): static { $this->hireDate = $hireDate; return $this; }

    public function getSalary(): string { return $this->salary; }
    public function setSalary(string $salary): static { $this->salary = $salary; return $this; }

    public function getWorkdayStartTime(): ?\DateTimeImmutable { return $this->workdayStartTime; }
    public function setWorkdayStartTime(?\DateTimeImmutable $workdayStartTime): static { $this->workdayStartTime = $workdayStartTime; return $this; }

    public function isActive(): bool { return $this->isActive; }
    public function setIsActive(bool $isActive): static { $this->isActive = $isActive; return $this; }

    public function getDepartment(): Department { return $this->department; }
    public function setDepartment(Department $department): static { $this->department = $department; return $this; }
}
