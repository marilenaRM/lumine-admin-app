<?php

declare(strict_types=1);

namespace App\Tests\Unit\Infra;

use PHPUnit\Framework\TestCase;

/**
 * Makes part of the rule at the top of docs/demo-coverage.md executable: every class under
 * src/Admin/ must be named on that page. It checks names only, not that the row naming a class is true.
 */
final class DocumentedAdminClassesTest extends TestCase
{
    private const MATRIX = 'docs/demo-coverage.md';
    private const ADMIN_DIRECTORY = 'src/Admin';

    public function testEveryAdminClassIsNamedInTheDemoCoverageMatrix(): void
    {
        $root = \dirname(__DIR__, 3);
        $matrixPath = $root . '/' . self::MATRIX;

        self::assertFileExists($matrixPath);
        $matrix = file_get_contents($matrixPath);
        self::assertIsString($matrix, \sprintf('Could not read %s.', self::MATRIX));

        $names = self::adminClassNames($root . '/' . self::ADMIN_DIRECTORY);
        self::assertNotEmpty($names, \sprintf('The scan found no class under %s/.', self::ADMIN_DIRECTORY));

        $missing = [];
        foreach ($names as $name) {
            if (1 !== preg_match('/\b' . preg_quote($name, '/') . '\b/', $matrix)) {
                $missing[] = \sprintf('  - %s', $name);
            }
        }

        self::assertSame(
            [],
            $missing,
            \sprintf(
                "These classes under %s/ are named nowhere in %s. Add each one to the row that demonstrates it, or classify it:\n%s",
                self::ADMIN_DIRECTORY,
                self::MATRIX,
                implode("\n", $missing),
            ),
        );
    }

    /**
     * @return list<string>
     */
    private static function adminClassNames(string $directory): array
    {
        $names = [];
        $files = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($directory, \FilesystemIterator::SKIP_DOTS | \FilesystemIterator::FOLLOW_SYMLINKS),
        );

        /** @var \SplFileInfo $file */
        foreach ($files as $file) {
            if ('php' === $file->getExtension()) {
                $names[] = $file->getBasename('.php');
            }
        }

        sort($names);

        return $names;
    }
}
