import { test, expect, type Page } from '@playwright/test';

/**
 * BKL-338 / BKL-339 — demo-app translations.
 *
 * BKL-338: the ArticleBuilder resource's block label ("Text block") and four
 * ArticleResource `withHelp()` sentences were hard-coded English literals that
 * printed unchanged in French. They are now translation keys.
 *
 * BKL-339: the article show page's infolist badge masked the bundle's
 * now-automatic enum translation with `formatStateUsing()`, and the icon
 * entry hard-coded English literals via `formatStateUsing()`/`icons()`, so
 * both printed English text and lowercase values in both locales. The badge
 * is translated automatically now that `formatStateUsing()` no longer masks
 * the enum; the icon entry now relies on the bundle's
 * `AbstractEntry::displayStateUsing()` hook.
 */

/**
 * Switches the admin locale on the current page and waits for the switch to
 * actually land. Selecting the option that is already active is a no-op the
 * bundle's switcher may or may not turn into a form submit, so switching
 * away and immediately back (or calling this twice with the same locale) can
 * race the following navigation; guard against it by checking the current
 * state first instead of switching unconditionally.
 */
async function switchLocale(page: Page, locale: 'en' | 'fr'): Promise<void> {
    const switcher = page.locator('#lumine-locale-switcher');
    await expect(switcher).toBeVisible();
    if ((await switcher.inputValue()) === locale) {
        return;
    }
    await switcher.selectOption(locale);
    // The select's value flips before the form is submitted; only a page
    // rendered in `locale` labels the EN option in that locale's own word
    // for "English" ("English" in English, "Anglais" in French) — this is
    // what confirms the resulting navigation actually landed.
    await expect(switcher.locator('option[value="en"]')).toContainText(locale === 'fr' ? 'Anglais' : 'English');
}

async function switchToFrench(page: Page): Promise<void> {
    await page.goto('/admin');
    await switchLocale(page, 'fr');
}

test.describe('Article translations (BKL-338, BKL-339)', () => {
    test.afterEach(async ({ page }) => {
        // Reset to English after each test: the locale lives in the server-side
        // session, which every test shares through the stored auth cookie.
        await switchLocale(page, 'en');
    });

    test('builder block Add button is translated in French', async ({ page }) => {
        await switchToFrench(page);
        await page.goto('/admin/article-builder');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /modifier|edit/i }).click();
        // Wait for the BuilderField's Stimulus controller to have rendered
        // before looking for its Add button, avoiding a race on first paint.
        await expect(page.locator('[data-controller="lumine-builder"]')).toBeVisible();

        // Before the fix, the Add button reads the untranslated literal
        // 'Text block' in French too (verified when this spec was written
        // against unmodified code, run before implementing the fix).
        await expect(page.getByRole('button', { name: /bloc de texte/i })).toBeVisible();
    });

    test('field help texts are translated in French', async ({ page }) => {
        await switchToFrench(page);
        await page.goto('/admin/article/new');

        await page.getByRole('tab', { name: 'Contenu', exact: false }).click();
        const contentPanel = page.getByRole('tabpanel', { name: 'Contenu' });
        // Before the fix, this paragraph reads the English sentence in French too.
        await expect(contentPanel.getByText('Optional code example embedded in the article.')).toHaveCount(0);
        await expect(contentPanel.getByText("Exemple de code facultatif intégré à l'article.")).toBeVisible();

        await page.getByRole('tab', { name: 'Publication', exact: false }).click();
        const publicationPanel = page.getByRole('tabpanel', { name: 'Publication' });
        await expect(publicationPanel.getByText('Pinned articles appear at the top of the listing page.')).toHaveCount(0);
        await expect(publicationPanel.getByText('Les articles à la une apparaissent en haut de la liste.')).toBeVisible();

        await page.getByRole('tab', { name: 'Métadonnées', exact: false }).click();
        const metadataPanel = page.getByRole('tabpanel', { name: 'Métadonnées' });
        await expect(metadataPanel.getByText('Auto-generated from the title. Edit only if you need a custom URL.')).toHaveCount(0);
        await expect(metadataPanel.getByText("Généré automatiquement à partir du titre. Modifiez-le uniquement si vous avez besoin d'une URL personnalisée.")).toBeVisible();
        await expect(metadataPanel.getByText('Broader subject areas this article relates to.')).toHaveCount(0);
        await expect(metadataPanel.getByText('Thématiques générales auxquelles se rattache cet article.')).toBeVisible();
    });

    test('status badge on the article show page is translated with its value colour', async ({ page }) => {
        // Published + featured fixture article.
        await page.goto('/admin/article/lancement-nouveau-catalogue');
        const statusDd = page.locator('main dt:text-is("Status") + dd');
        const statusBadge = statusDd.locator('span');
        // Before the fix, the badge already reads the raw, lowercase, untranslated
        // enum value 'published' in English too — confirm that state is false.
        await expect(statusBadge).not.toHaveText('published');
        await expect(statusBadge).toHaveText('Published');
        await expect(statusBadge).toHaveClass(/bg-green-100/);

        await switchToFrench(page);
        await page.goto('/admin/article/lancement-nouveau-catalogue');
        const statusDdFr = page.locator('main dt:text-is("Statut") + dd');
        const statusBadgeFr = statusDdFr.locator('span');
        // Before the fix, the French page also reads the raw English value 'published'.
        await expect(statusBadgeFr).not.toHaveText('published');
        await expect(statusBadgeFr).toHaveText('Publié');
        await expect(statusBadgeFr).toHaveClass(/bg-green-100/);

        // Draft fixture article, both locales.
        await page.goto('/admin/article/conseils-ergonomie-bureau');
        const draftBadgeFr = page.locator('main dt:text-is("Statut") + dd').locator('span');
        await expect(draftBadgeFr).not.toHaveText('draft');
        await expect(draftBadgeFr).toHaveText('Brouillon');
        await expect(draftBadgeFr).toHaveClass(/bg-ink-100/);

        await switchLocale(page, 'en');
        await page.goto('/admin/article/conseils-ergonomie-bureau');
        const draftBadgeEn = page.locator('main dt:text-is("Status") + dd').locator('span');
        await expect(draftBadgeEn).not.toHaveText('draft');
        await expect(draftBadgeEn).toHaveText('Draft');
        await expect(draftBadgeEn).toHaveClass(/bg-ink-100/);
    });

    test('featured icon on the article show page is translated with its value colour/icon', async ({ page }) => {
        // Featured fixture article, English.
        await page.goto('/admin/article/lancement-nouveau-catalogue');
        const featuredDd = page.locator('main dt:text-is("Featured") + dd');
        const featuredIcon = featuredDd.locator('span[data-icon]');
        await expect(featuredIcon).toHaveAttribute('data-icon', 'star');
        await expect(featuredIcon).toHaveClass(/text-yellow-600/);
        await expect(featuredIcon.locator('span')).toHaveText('Featured');

        // Featured fixture article, French — before the fix the label stays
        // English ('Featured') here too.
        await switchToFrench(page);
        await page.goto('/admin/article/lancement-nouveau-catalogue');
        const featuredDdFr = page.locator('main dt:text-is("À la une") + dd');
        const featuredIconFr = featuredDdFr.locator('span[data-icon]');
        await expect(featuredIconFr.locator('span')).not.toHaveText('Featured');
        await expect(featuredIconFr).toHaveAttribute('data-icon', 'star');
        await expect(featuredIconFr).toHaveClass(/text-yellow-600/);
        await expect(featuredIconFr.locator('span')).toHaveText('En vedette');

        // Non-featured fixture article, French.
        await page.goto('/admin/article/tendances-tech-du-moment');
        const standardDdFr = page.locator('main dt:text-is("À la une") + dd');
        const standardIconFr = standardDdFr.locator('span[data-icon]');
        await expect(standardIconFr).toHaveAttribute('data-icon', 'document');
        await expect(standardIconFr).toHaveClass(/text-ink-600/);
        await expect(standardIconFr.locator('span')).toHaveText('Standard');

        // Non-featured fixture article, English.
        await switchLocale(page, 'en');
        await page.goto('/admin/article/tendances-tech-du-moment');
        const standardDdEn = page.locator('main dt:text-is("Featured") + dd');
        const standardIconEn = standardDdEn.locator('span[data-icon]');
        await expect(standardIconEn).toHaveAttribute('data-icon', 'document');
        await expect(standardIconEn).toHaveClass(/text-ink-600/);
        await expect(standardIconEn.locator('span')).toHaveText('Standard');
    });
});
