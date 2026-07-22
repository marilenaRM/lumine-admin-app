# Demo Coverage Matrix

This page is the maintained contract between [LumineAdminBundle](https://github.com/marilenaRM/lumine-admin-bundle) public capabilities and **this demo application**. Demo-source paths (`src/…`, `config/…`, `templates/…`, `assets/…`) are local to this repository; the tests named in the *Smoke or regression proof* column live in the bundle's own suite (in the bundle repository, run against its self-contained `tests/Application/`).

Every new public bundle capability must either be added to this matrix with a demo proof, linked to a follow-up backlog item, or explicitly classified as not UI-representable. Review should fail when a new public capability changes demo coverage without updating this page.

Coverage categories:

- `represented visually` - visible in the demo UI without a special setup step.
- `represented by workflow` - exercised through a demo user flow, controller route, LiveComponent interaction, or smoke test.
- `represented by configuration` - proven by demo application configuration, service discovery, importmap, assets, or bundle registration.
- `not UI-representable` - public behavior that is better proven by tests, documentation, or generated code rather than by a visible demo screen.

## Represented Visually

| Capability | Demo proof | Smoke or regression proof | Follow-up gap |
|---|---|---|---|
| Admin dashboard landing page | `src/Admin/AppDashboard.php` | `tests/Functional/AdminControllerTest.php::testDashboard()` | None |
| Dashboard `StatsCard` widgets | `AppDashboard::configureWidgets()` contains user, article, product, delivered-order and media counters, including description and trend examples | `testDashboardRendersRichStatsAndChartWidgets()` covers stat description and trend output | None |
| Dashboard `LineChart`, `PieChart` and `BarChart` widgets | `AppDashboard::configureWidgets()` adds monthly article, status/product pie charts and an order-status bar chart backed by Doctrine counts | `testDashboardRendersRichStatsAndChartWidgets()` covers Chart.js controller attributes for line, pie and bar widgets plus bar-chart labels/data | None |
| Dashboard table widget | `src/Admin/RecentOrdersWidget.php` | `testDashboardTableWidgetRendersOrders()` | None |
| Navigation groups | `AppDashboard::configureNavigation()` groups catalog, orders, content, users, media and configuration | Dashboard/list smoke tests traverse grouped resources | None |
| Navigation link and separator | `NavigationSeparator::make()` and `NavigationLink::make('Documentation', ...)` in `AppDashboard` | Covered visually by dashboard rendering | None |
| Resource navigation badges | `src/Admin/ProductResource.php` calls `setBadge()` and `setBadgeColor()` | `tests/Unit/Controller/AdminControllerBadgeCacheTest.php` covers badge callback caching | None |
| CRUD resource lists | `ProductResource`, `UserResource`, `ArticleResource`, `OrderResource`, `MediaResource`, `SettingsResource` | `testProductList()`, `testOrderResourceListIsAccessible()` and component list tests | None |
| Toggleable list columns | `ProductResource` makes image, category and creation date user-toggleable | Field, LiveComponent and Stimulus tests cover the public option, accessible menu, DOM visibility and resource-scoped persistence | None |
| Table grouping | `OrderResource` marks `createdAt`, `status` and `customer` as `->groupable()`; overrides `configureTableGroups()` to add a label override for `createdAt` | `ResourceListGroupingTest` covers group-header rendering, direction toggle, contiguous rows and invalid-field fallback; unit tests cover trait value/label resolution and `TableGroupCollection` iterability | Per-group summaries planned (BKL-094-debt-summaries) |
| Resource list widgets | `ProductResource::configureListWidgets()` displays filtered total, in-stock count and average price cards | `ResourceListComponentTest::testListWidgetsReceiveCurrentSearchAndFilterState()` proves live search/filter propagation | None |
| Column summaries | `ArticleResource` summarizes the super-admin-visible view-count column for the current page and filtered query | `ResourceListComponentTest::testColumnSummarySeparatesCurrentPageAndFilteredTotal()` plus field and `TableSummary` unit tests | None |
| Create/edit/show/delete actions | CRUD actions are configured across product, article, order, media and user resources; product and user delete actions demonstrate `DeleteAction::requireRole()` | Functional create/edit/delete/show tests in `AdminControllerTest`; `testDemoProductActionRolesAreEnforcedOnServerEndpoints()` covers the demo delete role | None |
| Dedicated detail infolists | `ArticleResource::configureInfolist()` separates its read-only page from form fields and demonstrates sections, columns, descriptions, placeholders, badges, icons, image/media, rich text, key/value and repeated/table entries | `testArticleDetailRendersDedicatedInfolist()` covers the demo infolist; existing detail tests continue to cover the field-based fallback on resources without `configureInfolist()` | None |
| Text, email, textarea, number, money, boolean and datetime fields | `ProductResource`, `UserResource`, `ArticleResource`, `RecentOrdersWidget`; product/article dates use custom formats | Resource form/list smoke tests and focused field unit tests cover representative rendering; table summary tests cover dynamic article numbers | None |
| Choice and enum fields | `ArticleResource`, `OrderResource`, `MediaResource`; article priority is expanded and article distribution channels are expanded/multiple | List/form smoke tests cover representative pages; `testArticleFormRendersCollectionFieldAndExpandedChoices()` covers expanded single/multiple choices | None |
| Relation fields | `ProductResource` category/tags and `OrderResource` customer; product tags use expanded checkboxes and a custom choice label | Product create/update and order resource smoke tests; `testProductFormRendersSectionDescriptionsAndExpandedRelationChoices()` covers expanded relation rendering | None |
| Collection fields | `ArticleResource` exposes article takeaways with `CollectionField` | `testArticleFormRendersCollectionFieldAndExpandedChoices()` covers editing and `testArticleDetailRendersDedicatedInfolist()` covers the independent repeatable detail presentation | None |
| File and image fields | `ArticleResource` cover image, `ProductResource` product image, `OrderItemRelationManager` product thumbnail, `MediaResource` image/document fields; demo upload fields enable orphan deletion | `testArticleFormPersistsUploadedCoverImage()`, `testArticleListRendersCoverImageThumbnail()`, `testProductListRendersCoverImageThumbnail()` and `testOrderResourceShowDisplaysRelationManager()` cover upload/list/relation thumbnails; upload security is covered by unit tests | None |
| Rich text, slug, tags, password, color, range and key-value fields | `ArticleResource`, `UserResource`, `SettingsResource`; settings metadata uses custom key-value rows and article views use dynamic badge color | Page rendering tests cover representative resources; `testArticleDetailRendersDedicatedInfolist()` and `StructuredEntryTest` cover sanitized rich text and key/value detail rendering | None |
| Field visibility modifiers | `ArticleResource` uses `hideWhen()` for the summarized view-count field and other resources use index/form/detail visibility modifiers | Focused field tests cover visibility callbacks; `testArticleInfolistUsesPlaceholdersAndOmitsFormOnlyValues()` proves that form-only state does not leak into the dedicated detail | None |
| Sections | `ProductResource` uses described pricing and collapsible classification sections | `testCollapsibleSectionRendersDataController()`, `testNonCollapsibleSectionOmitsDataController()` and `testProductFormRendersSectionDescriptionsAndExpandedRelationChoices()` | None |
| Tabs | `UserResource` and `ArticleResource` use tabbed forms | Functional page rendering covers tabbed resources | None |
| Callout (info/warning/danger/success notices) | `ArticleResource` places a `Callout::withVariant('info')` on the Content tab and a `Callout::withVariant('warning')` on the Publication tab | `e2e/tests/article.spec.ts` — "content tab shows info callout" (`role="note"`) and "publication tab shows warning callout" (`role="alert"`) | None |
| LinkAction (external URL in header) | `ArticleResource::configureActions()` adds `LinkAction::make()->withUrl('https://symfony.com/blog')` | `e2e/tests/article.spec.ts` — "header shows Export CSV and LinkAction" verifies `href` and `target="_blank"` | None |
| StackedColumn | `UserResource` groups `name` and `email` into a single `identity` column on the list page | `StackedColumnFunctionalTest` covers header label and stacked cell values | None |
| Wizard | `OrderResource` uses a two-step wizard | Order form/resource smoke tests | None |
| Filter bar and filters | `ProductResource` and `ArticleResource` configure text, boolean, number range, date range, entity and select filters; `ProductResource` also exposes a whitelisted advanced query builder for text, boolean, number, date and category rules | `ResourceListComponentTest` covers simple filters, advanced AND/OR rules, malicious browser state, reset, custom alias filtering and pagination | None |
| Global search UI | `ProductResource`, `UserResource`, `ArticleResource` are globally searchable | `GlobalSearchComponentTest` covers positive, negative, max-results and permission-filtered results | None |
| Relation managers | `ArticleResource` exposes comments; `OrderResource` exposes order items | Relation manager functional tests cover panel, create, edit, delete, ownership and mapped-by protection | None |
| Soft-delete list affordance | `Article` implements `SoftDeletableInterface` and the list component exposes show-deleted behavior; `Note` demonstrates the `deletedAt` property fallback without implementing the interface | `ResourceListComponentTest` covers hidden, visible and reset behavior; `AdminControllerTest` BKL-060 section covers delete, exclusion, toggle and restore workflows for the fallback convention | None |
| HR navigation group | `AppDashboard::configureNavigation()` adds a `nav.group.hr` group with DepartmentResource, EmployeeResource and LeaveRequestResource | `HrResourceTest` list/show/create smoke tests | None |
| Department CRUD resource | `src/Admin/DepartmentResource.php` — text fields (code, name, description), TextFilter on name, global search on name and code | `HrResourceTest::testDepartmentListIsAccessible()`, `testDepartmentShowIsAccessible()`, `testDepartmentCreateIsAccessible()` | None |
| Employee CRUD resource with Tabs | `src/Admin/EmployeeResource.php` — Tabs for profile/employment, `BooleanField::withSwitch()`, `DateField`, `MoneyField`, `RelationField` to Department, `BooleanFilter`, `EntityFilter`, global search on firstName/lastName/email | `HrResourceTest::testEmployeeListIsAccessible()`, `testEmployeeShowIsAccessible()`, `testEmployeeListShowsName()` | None |
| Employee table scopes (active/inactive) | `EmployeeResource::configureTableTabs()` — all/active/inactive scopes via `TableTab::withQuery()`, active tab shows badge count | `HrResourceTest` list smoke test covers the tabbed list page | None |
| LeaveRequest CRUD with EnumField and ModalActions | `src/Admin/LeaveRequestResource.php` — `EnumField` for status with colors, `DateField`, `RelationField` to Employee, `SelectFilter`, two `ModalAction`s (approve/reject) updating status, `TableTab` scopes for all/pending/approved/rejected | `HrResourceTest::testLeaveRequestListIsAccessible()`, `testLeaveRequestShowIsAccessible()`, `testLeaveRequestCreateIsAccessible()` | None |
| Realistic HR fixtures | `src/DataFixtures/AppFixtures.php` seeds 8 departments, 15 employees and 12 leave requests with varied statuses (Approved/Rejected/Pending) | Smoke tests pass against the seeded schema | None |

## Represented by Workflow

| Capability | Demo proof | Smoke or regression proof | Follow-up gap |
|---|---|---|---|
| Live search, sort and pagination | `Admin:ResourceList` is used by resource lists | `ResourceListComponentTest` covers search, sort and pagination | None |
| URL-persisted filter state | Resource list LiveComponent filters drive query state | `ResourceListComponentTest` covers multiple filter flows and reset | None |
| CSV export | `ProductResource`, `ArticleResource` and `OrderResource` configure `ExportAction` | Functional import/export tests cover formats, filters and CSV/XLSX formula-injection hardening | None for CSV |
| XLSX export option | `ProductResource` declares `ExportAction::make()->withFormats(['csv', 'xlsx'])`; the demo app requires `phpoffice/phpspreadsheet` | Functional tests cover the rendered XLSX link, optional dependency behavior and filtered XLSX export content | None |
| CSV import | `UserResource` configures `ImportAction` with columns, handler and `requireRole()` | Import functional tests cover access, success, invalid rows and misconfiguration; `testDemoImportAndBulkActionRolesAreEnforcedOnServerEndpoints()` covers the demo import role | None |
| Bulk delete | `ProductResource`, `ArticleResource` and `MediaResource` expose `BulkDeleteAction`; product bulk delete demonstrates `BulkDeleteAction::requireRole()` | Functional and unit tests cover bulk behavior and CSRF | None |
| Custom bulk action | `ArticleResource` publishes articles; `MediaResource` removes files; both custom actions demonstrate `BulkAction::requireRole()` | Functional coverage exists for bulk infrastructure; `testDemoImportAndBulkActionRolesAreEnforcedOnServerEndpoints()` covers the article publish role | None |
| Row actions | `ProductResource` defines a custom row link to the show route | Functional list smoke tests render product actions | None |
| Grouped conditional actions | `ArticleResource` groups duplicate/preview links; archived records disable duplicate and hide preview | `ActionGroupTest::testGroupedItemsHonorRecordConditions()` covers group integration | None |
| Conditional record actions | `OrderResource` exposes cancellation on list/detail, hides cancelled orders, disables shipped/delivered transitions, requires confirmation and uses `ModalAction::handle()` | `testRecordActionIsAvailableOnShowPageWhenTransitionIsValid()` and `testDisabledRecordTransitionIsEnforcedByModalEndpoints()` prove rendering and GET/POST server enforcement | None |
| Modal actions and business lifecycle | `ProductResource` validates that a product price is positive before applying a discount; `OrderResource` cancels orders; both demonstrate `ModalAction::requireRole()` | Modal and bulk lifecycle tests cover ordered success hooks, user interruption, exceptions and transaction rollback after an internal flush | None |
| Record-level edit authorization | `UserAdminVoter` blocks editing super-admin records for regular admins | Functional tests cover admin and super-admin cases | None |
| Record-level show authorization | `UserAdminVoter` blocks inactive-user detail pages for regular admins while allowing super-admins | `testUserCanShowRecordHidesInactiveUserShowControlForRegularAdmin()` and `testUserCanShowRecordDeniesInactiveUserShowEndpointForRegularAdmin()` | None |
| Record-level delete authorization | `UserAdminVoter` blocks deleting the current user | `testUserCanDeleteRecordHidesCurrentUserDeleteControl()` and `testUserCanDeleteRecordDeniesDeletingCurrentUserEndpoint()` | None |
| Resource-level action authorization | `ProductAdminVoter` and `UserAdminVoter` demonstrate prioritized resource/record decisions; product, user, article, order and media resources demonstrate action-builder `requireRole()` | Functional tests cover restricted endpoints, including demo action-role endpoints | None |
| Custom collection queries | `InStockProductResource::findDataCollection()` and `CustomAliasProductResource::findDataCollection()` | Component tests cover custom alias search, sort, filter and counts | None |
| Custom item lookup | `FeaturedProductResource::findDataItem()` | Current proof is code-level in the demo resource | `BKL-058` adds a real string/slug URL resource |
| Soft delete restore workflow | Soft-deletable resources support show-deleted and restore routes | Component/controller tests cover the mechanics | `BKL-057` makes the workflow visible from initial fixtures |

## Represented by Configuration

| Capability | Demo proof | Smoke or regression proof | Follow-up gap |
|---|---|---|---|
| Bundle registration | `config/bundles.php` registers `LumineAdminBundle` | `bin/agent-check` lints the demo container | None |
| Admin routes | `config/routes/admin.yaml` imports `@LumineAdminBundle/config/routes.yaml` | Route loader tests and functional admin requests | None |
| Bundle configuration | `config/packages/lumine_admin.yaml` sets title, color, dark mode default and security | Dependency-injection tests cover config defaults and custom values | None (test `testDarkModeConfigFalseRendersDefaultDarkFalseInScript()` proves the config → HTML pipeline) |
| Demo resource autodiscovery | `config/services.yaml` autowires/autoconfigures `App\Admin\` | Container lint and functional resource routes | None |
| Tailwind source scanning | `assets/styles/app.css` scans local and bundle templates | `bin/agent-check` validates templates and assets indirectly | None (importmap script-tag presence is verified by `testBodyExposesLumineStimulusControllerAttributes()`) |
| AssetMapper/importmap runtime | `importmap.php` declares `app`, Stimulus, LiveComponent and Chart.js entries | Container/asset integration is exercised by page rendering | None (importmap script-tag presence is verified by `testBodyExposesLumineStimulusControllerAttributes()`) |
| LiveComponent runtime | `assets/controllers.json` enables `@symfony/ux-live-component` with CSS auto-import | Component tests instantiate `Admin:ResourceList` and `Admin:GlobalSearch` | None |
| Stimulus controllers | Bundle controllers live in `assets/controllers/`; demo pages render controller data attributes | Collapsible JS/unit and functional tests cover one controller end-to-end | None (body `data-controller` attributes for `lumine-modal-action`, `lumine-layout`, `lumine-confirm-modal` are asserted by `testBodyExposesLumineStimulusControllerAttributes()`) |
| Chart.js integration | `importmap.php` includes `chart.js/auto`; dashboard uses line, pie and bar chart widgets | `testDashboardRendersRichStatsAndChartWidgets()` covers server-rendered Chart.js controller attributes; browser-level initialization remains tracked separately | None (chart `data-controller` attributes are asserted by `testDashboardRendersRichStatsAndChartWidgets()`; BKL-056 adds importmap tag assertion) |
| Translations and locale switcher | `translations/LumineAdminBundle.{en,fr,de,es,it,pt,nl,pl}.yaml` ship bundle messages (8 locales, key-parity enforced against `en` by `LocaleParityTest`); the navbar exposes the configured `lumine_admin.locales` | Template rendering uses the translation domain; `testDashboardLocaleSwitcherPersistsSelectedLocale()` covers the session-backed switcher | Functional rendering assertions (`testDashboardRendersEnglishTranslationsByDefault()`, `testDashboardRendersFrenchTranslationsWithAcceptLanguageHeader()`) only cover EN and FR; the other 6 locales are verified at the translation-file level (key parity, no empty values), not via rendered-page assertions |
| Optional PhpSpreadsheet integration | Root `composer.json` suggests `phpoffice/phpspreadsheet`; the demo app installs it to prove XLSX end to end | Import/export tests cover absence/presence behavior and demo XLSX export with active filters | None |
| Default resource metadata fallbacks | `src/Admin/CommentResource.php` uses bare `#[AsAdminResource]` with no arguments, proving label/slug/icon/order are resolved by fallback; appears in the ungrouped catch-all sidebar group (not in any named navigation group) | `testDefaultResourceMetadataFallbacks()` asserts `Comments`/`comment`/`squares-2x2`/`0` and that the list route responds 200 | None |
| Custom admin pages | `src/Admin/FeaturesPage.php` and `templates/admin/features.html.twig` provide an application-owned feature catalogue in the sidebar | Functional tests cover rendering, breadcrumbs, navigation metadata, role-based hiding and direct 403 enforcement | None |

## Not UI-Representable

| Capability | Current proof | Reason | Follow-up gap |
|---|---|---|---|
| Public API and BC classification | `docs/public-api.md` | Stability policy is a maintainer contract rather than UI behavior | None |
| Generated route names and requirements | `docs/configuration.md`, `docs/public-api.md`, `tests/Unit/Routing/AdminRouteLoaderTest.php` | Route metadata is better asserted by tests than by a visible page | None |
| Duplicate resource slug failure | `tests/Unit/Registry/ResourceRegistryTest.php` | The correct behavior is container/registry failure | None |
| Invalid global-search fields | `GlobalSearchComponentTest` and fixture resources under `tests/Fixtures/Admin/GlobalSearch` | The correct behavior is an exception, not a demo screen | None |
| Broken relation-manager configurations | Relation-manager fixture resources under `tests/Fixtures/Admin/RelationManagers` | The correct behavior is a maintainer-facing exception | None |
| Maker command generation | `testGeneratedFileCompilesAndExtendsAbstractResource()` in `tests/Unit/Maker/MakeAdminResourceTest.php` verifies the generated PHP is syntactically valid (`php -l`), extends `AbstractResource`, and carries exactly one `#[AsAdminResource]` attribute | The maker produces source code, not a persistent demo screen | None |
| `RowAction` target authorization | `requireRole()`, `visibleWhen()` and `disabledWhen()` are covered by action unit/component behavior | Row actions generate links; sensitive target routes must enforce their own authorization | None |
| String/UUID route identifiers | Route loader and resource APIs accept `int|string` | A visible proof needs a real slug/UUID-backed demo resource | `BKL-058` |
| `deletedAt` soft-delete fallback without interface | `Note` entity without `SoftDeletableInterface` demonstrates the fallback via `deletedAt` property; `NoteResource` exposes it in CRUD; AppFixtures seed active and pre-deleted notes; `AdminControllerTest` BKL-060 section proves delete, exclusion, toggle and restore workflows | The recommended demo path remains `SoftDeletableInterface`; the fallback is now visible in the demo | None |
| Custom `DataProviderInterface` (DTO/non-Doctrine resource) | `WeatherResource` + `WeatherDataProvider` — 20 in-memory `WeatherForecast` DTOs across 7 cities and 5 conditions; `WeatherDashboard` at `/admin/dashboard/weather`; covered by `tests/Functional/WeatherResourceTest.php` (8 tests) | Demonstrates the ORM-agnostic data provider pattern without any Doctrine dependency | None |

## Follow-up Gaps

The current demo is intentionally useful before it is exhaustive. The following backlog items are the maintained gap list for demo coverage:

- `BKL-054` - make XLSX export demonstrable or remove the demo claim.
- `BKL-055` - represent `make:admin:resource` in the demo workflow.
- `BKL-057` - make soft-deleted records visible from initial demo fixtures.
- `BKL-058` - represent string/slug identifiers in a demo resource.
