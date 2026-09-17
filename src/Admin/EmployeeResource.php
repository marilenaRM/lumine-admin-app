<?php

declare(strict_types=1);

namespace App\Admin;

use App\Admin\Showcase\ShowcaseFeature;
use App\Entity\Department;
use App\Entity\Employee;
use Doctrine\ORM\QueryBuilder;
use LumineAdmin\Action\ActionCollection;
use LumineAdmin\Action\CreateAction;
use LumineAdmin\Action\DeleteAction;
use LumineAdmin\Action\EditAction;
use LumineAdmin\Action\ShowAction;
use LumineAdmin\Attribute\AsAdminResource;
use LumineAdmin\Field\BooleanField;
use LumineAdmin\Field\DateField;
use LumineAdmin\Field\EmailField;
use LumineAdmin\Field\FieldCollection;
use LumineAdmin\Field\MoneyField;
use LumineAdmin\Field\RelationField;
use LumineAdmin\Field\Tabs;
use LumineAdmin\Field\TextField;
use LumineAdmin\Field\TimeField;
use LumineAdmin\Filter\BooleanFilter;
use LumineAdmin\Filter\EntityFilter;
use LumineAdmin\Filter\FilterCollection;
use LumineAdmin\Resource\AbstractResource;
use LumineAdmin\TableTab\TableTab;
use LumineAdmin\TableTab\TableTabCollection;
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
            Tabs::make()
                ->tab('employee.tab.contact', [
                    TextField::make('firstName')
                        ->setLabel('employee.field.first_name')
                        ->setSortable()
                        ->setSearchable()
                        ->required(),
                    TextField::make('lastName')
                        ->setLabel('employee.field.last_name')
                        ->setSortable()
                        ->setSearchable()
                        ->required(),
                    EmailField::make('email')
                        ->setLabel('employee.field.email')
                        ->copyable()
                        ->required(),
                ], description: 'employee.section.contact_description')
                ->tab('employee.tab.employment', [
                    RelationField::forEntity('department', Department::class, 'name')
                        ->setLabel('employee.field.department'),
                    DateField::make('hireDate')
                        ->setLabel('employee.field.hire_date')
                        ->setSortable()
                        ->required()
                        ->setPermission(new Expression("is_granted('ROLE_HR') or is_granted('ROLE_ADMIN')")),
                    MoneyField::make('salary')
                        ->setLabel('employee.field.salary')
                        ->required()
                        ->summarize('sum')
                        ->setPermission('ROLE_HR'),
                    TimeField::make('workdayStartTime')
                        ->setLabel('employee.field.workday_start_time'),
                    BooleanField::make('isActive')
                        ->setLabel('employee.field.is_active')
                        ->withSwitch(),
                ], description: 'employee.section.employment_description'),
        ]);
    }

    public function configureFormOptions(string $operation): array
    {
        // $operation is ignored: modal_create/modal_edit go through the same guard; only salary's permission matters.
        $fields = $this->configureFields();
        $validateSalary = $this->security === null
            || $fields->isFieldPermissionGranted($fields->get('salary'), $this->security);

        return [
            'validation_groups' => $validateSalary
                ? ['Default', Employee::SALARY_VALIDATION_GROUP]
                : ['Default'],
        ];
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
            BooleanFilter::make('isActive')->setLabel('employee.filter.is_active'),
            EntityFilter::make('department')->setLabel('employee.filter.department'),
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
