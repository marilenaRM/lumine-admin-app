<?php

declare(strict_types=1);

namespace App\Tests\Unit\Infra;

use PHPUnit\Framework\TestCase;
use Symfony\Component\Yaml\Yaml;

/**
 * Guards the fix of BKL-325: the php service must run under the host UID/GID
 * instead of root, so it stops writing root-owned files into the bind-mounted
 * checkout. See README.md, "Permission denied on files created before BKL-325".
 */
final class DockerComposeUserTest extends TestCase
{
    private const COMPOSE_FILE = 'compose.yaml';
    private const MAKEFILE = 'Makefile';
    private const CI_WORKFLOW = '.github/workflows/ci.yml';

    public function testPhpServiceRunsUnderTheHostUidAndGid(): void
    {
        $compose = self::readCompose();

        self::assertArrayHasKey('php', $compose['services'] ?? [], 'compose.yaml has no services.php (BKL-325).');
        self::assertSame(
            '${HOST_UID:-1000}:${HOST_GID:-1000}',
            $compose['services']['php']['user'] ?? null,
            'services.php.user in compose.yaml must run the container under the host UID/GID (BKL-325).',
        );
    }

    public function testPhpServiceHasNoChmodCommand(): void
    {
        $compose = self::readCompose();

        $command = $compose['services']['php']['command'] ?? null;

        if (null === $command) {
            self::assertTrue(true);

            return;
        }

        self::assertStringNotContainsString(
            'chmod',
            $command,
            'services.php.command in compose.yaml must not chmod public/uploads any more: the host-UID process already owns it (BKL-325).',
        );
    }

    public function testMakefileExportsHostUidAndGid(): void
    {
        $makefile = self::readFile(self::MAKEFILE);

        self::assertMatchesRegularExpression(
            '/^export HOST_UID \?= \$\(shell id -u\)$/m',
            $makefile,
            'Makefile must export HOST_UID ?= $(shell id -u) so the php service runs under the host user (BKL-325).',
        );
        self::assertMatchesRegularExpression(
            '/^export HOST_GID \?= \$\(shell id -g\)$/m',
            $makefile,
            'Makefile must export HOST_GID ?= $(shell id -g) so the php service runs under the host group (BKL-325).',
        );
    }

    public function testCiExportsTheRunnerUidAndGid(): void
    {
        $workflow = self::readFile(self::CI_WORKFLOW);

        self::assertStringContainsString(
            'HOST_UID=$(id -u)',
            $workflow,
            \sprintf(
                '%s must export HOST_UID=$(id -u), otherwise the php service falls back to 1000:1000 against the runner-owned checkout (BKL-325).',
                self::CI_WORKFLOW,
            ),
        );
    }

    /**
     * @return array<string, mixed>
     */
    private static function readCompose(): array
    {
        $compose = Yaml::parse(self::readFile(self::COMPOSE_FILE));
        self::assertIsArray($compose, \sprintf('Could not parse %s.', self::COMPOSE_FILE));

        return $compose;
    }

    private static function readFile(string $path): string
    {
        $root = \dirname(__DIR__, 3);
        $fullPath = $root . '/' . $path;

        self::assertFileExists($fullPath);
        $contents = file_get_contents($fullPath);
        self::assertIsString($contents, \sprintf('Could not read %s.', $path));

        return $contents;
    }
}
