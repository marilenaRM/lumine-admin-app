<?php

declare(strict_types=1);

namespace App\Tests\Unit\Infra;

use App\Admin\Showcase\ShowcaseFeature;
use PHPUnit\Framework\TestCase;

/**
 * Makes part of the rule at the top of docs/demo-coverage.md executable: every case of
 * ShowcaseFeature must carry a `ShowcaseFeature::<CaseName>` token on a table row of that
 * page, and every such token must name a case that exists. It checks the token's presence
 * and spelling only, not that the row holding it really demonstrates the case, and not that
 * the getShowcasedFeatures() declaration pointing at it is true.
 */
final class DocumentedShowcaseFeaturesTest extends TestCase
{
    private const MATRIX = 'docs/demo-coverage.md';

    public function testEveryShowcaseFeatureIsNamedOnATableRow(): void
    {
        $root = \dirname(__DIR__, 3);
        $matrixPath = $root . '/' . self::MATRIX;

        self::assertFileExists($matrixPath);
        $matrix = file_get_contents($matrixPath);
        self::assertIsString($matrix, \sprintf('Could not read %s.', self::MATRIX));

        $tokens = self::tokensOnTableRows($matrix);

        $cases = ShowcaseFeature::cases();
        self::assertNotEmpty($cases, 'ShowcaseFeature declares no case.');

        $missing = [];
        foreach ($cases as $case) {
            if (!\in_array($case->name, $tokens, true)) {
                $missing[] = \sprintf('  - %s', $case->name);
            }
        }

        self::assertSame(
            [],
            $missing,
            \sprintf(
                "These ShowcaseFeature cases carry no `ShowcaseFeature::<CaseName>` token on a table row of %s. Add the token to the row that demonstrates each one:\n%s",
                self::MATRIX,
                implode("\n", $missing),
            ),
        );
    }

    public function testEveryShowcaseFeatureTokenNamesAnExistingCase(): void
    {
        $root = \dirname(__DIR__, 3);
        $matrixPath = $root . '/' . self::MATRIX;

        self::assertFileExists($matrixPath);
        $matrix = file_get_contents($matrixPath);
        self::assertIsString($matrix, \sprintf('Could not read %s.', self::MATRIX));

        $caseNames = array_map(static fn (ShowcaseFeature $case): string => $case->name, ShowcaseFeature::cases());

        preg_match_all('/`ShowcaseFeature::([A-Za-z0-9]+)`/', $matrix, $matches);
        $tokens = array_unique($matches[1]);

        $unknown = [];
        foreach ($tokens as $token) {
            if (!\in_array($token, $caseNames, true)) {
                $unknown[] = \sprintf('  - %s', $token);
            }
        }

        self::assertSame(
            [],
            $unknown,
            \sprintf(
                "These `ShowcaseFeature::<CaseName>` tokens in %s do not name an existing ShowcaseFeature case:\n%s",
                self::MATRIX,
                implode("\n", $unknown),
            ),
        );
    }

    /**
     * @return list<string>
     */
    private static function tokensOnTableRows(string $matrix): array
    {
        // The /u modifier is mandatory: without it, \R splits the raw UTF-8 bytes of
        // multi-byte characters (e.g. "✅"), corrupting subsequent lines mid-character.
        $lines = preg_split('/\R/u', $matrix);
        self::assertIsArray($lines);

        $tokens = [];
        foreach ($lines as $line) {
            if (!str_starts_with($line, '|')) {
                continue;
            }

            if (preg_match_all('/`ShowcaseFeature::([A-Za-z0-9]+)`/', $line, $matches)) {
                array_push($tokens, ...$matches[1]);
            }
        }

        return $tokens;
    }
}
