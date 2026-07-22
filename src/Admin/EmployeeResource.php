<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Department;
use App\Entity\Employee;
use Doctrine\ORM\QueryBuilder;
use Sensiolabs\LumineAdminBundle\Action\ActionCollection;
use Sensiolabs\LumineAdminBundle\Action\CreateAction;
use Sensiolabs\LumineAdminBundle\Action\DeleteAction;
use Sensiolabs\LumineAdminBundle\Action\EditAction;
use Sensiolabs\LumineAdminBundle\Action\ShowAction;
use Sensiolabs\LumineAdminBundle\Attribute\AsAdminResource;
use Sensiolabs\LumineAdminBundle\Field\BooleanField;
use Sensiolabs\LumineAdminBundle\Field\DateField;
use Sensiolabs\LumineAdminBundle\Field\EmailField;
use Sensiolabs\LumineAdminBundle\Field\FieldCollection;
use Sensiolabs\LumineAdminBundle\Field\MoneyField;
use Sensiolabs\LumineAdminBundle\Field\RelationField;
use Sensiolabs\LumineAdminBundle\Field\Section;
use Sensiolabs\LumineAdminBundle\Field\TextField;
use Sensiolabs\LumineAdminBundle\Filter\BooleanFilter;
use Sensiolabs\LumineAdminBundle\Filter\EntityFilter;
use Sensiolabs\LumineAdminBundle\Filter\FilterCollection;
use Sensiolabs\LumineAdminBundle\Resource\AbstractResource;
use Sensiolabs\LumineAdminBundle\TableTab\TableTab;
use Sensiolabs\LumineAdminBundle\TableTab\TableTabCollection;
use Symfony\Component\ExpressionLanguage\Expression;

#[AsAdminResource(label: 'resource.employee.label', icon: 'users', order: 21)]
final class EmployeeResource extends AbstractResource
{
    public function getEntityClass(): string
    {
        return Employee::class;
    }

    public function getShowcasedFeatures(): array
    {
        return ShowcaseFeature::descriptors(
            ShowcaseFeature::FormTabs,
            ShowcaseFeature::TableSummary,
            ShowcaseFeature::Copyable,
            ShowcaseFeature::Filters,
            ShowcaseFeature::TableTabs,
            ShowcaseFeature::GlobalSearch,
            ShowcaseFeature::FieldPermissions,
        );
    }

    public function configureFields(): FieldCollection
    {
        return FieldCollection::make([
            Section::make('employee.section.contact')
                ->withDescription('employee.section.contact_description')
                ->withColumns(2)
                ->withFields([
                    TextField::make('firstName')
                        ->setSortable()
                        ->setSearchable()
                        ->required(),
                    TextField::make('lastName')
                        ->setSortable()
                        ->setSearchable()
                        ->required(),
                    EmailField::make('email')
                        ->copyable()
                        ->required(),
                ]),
            Section::make('employee.section.employment')
                ->withDescription('employee.section.employment_description')
                ->withColumns(2)
                ->withFields([
                    RelationField::forEntity('department', Department::class, 'name'),
                    DateField::make('hireDate')
                        ->setSortable()
                        ->required()
                        ->setPermission(new Expression("is_granted('ROLE_HR') or is_granted('ROLE_ADMIN')")),
                    MoneyField::make('salary')
                        ->required()
                        ->summarize('sum')
                        ->setPermission('ROLE_HR'),
                    BooleanField::make('isActive')
                        ->withSwitch(),
                ]),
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

    public function configureFilters(): FilterCollection
    {
        return FilterCollection::make([
            BooleanFilter::make('isActive'),
            EntityFilter::make('department'),
        ]);
    }

    public function configureTableTabs(): TableTabCollection
    {
        return TableTabCollection::make([
            TableTab::make('all', 'table_tab.all'),
            TableTab::make('active', 'employee.tab_scope.active')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0] . '.isActive = :tab_active')
                       ->setParameter('tab_active', true);
                })
                ->withBadge(),
            TableTab::make('inactive', 'employee.tab_scope.inactive')
                ->withQuery(static function (QueryBuilder $qb): void {
                    $qb->andWhere($qb->getRootAliases()[0] . '.isActive = :tab_inactive')
                       ->setParameter('tab_inactive', false);
                }),
        ]);
    }

    public function isGloballySearchable(): bool
    {
        return true;
    }

    public function configureGlobalSearchFields(): array
    {
        return ['firstName', 'lastName', 'email'];
    }
}
