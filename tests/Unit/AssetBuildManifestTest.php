<?php

declare(strict_types=1);

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * The layout loads committed *.min.* files built by `npm run build:assets`.
 * This fails when a source was edited without rebuilding, so a stale
 * minified file cannot be deployed.
 */
class AssetBuildManifestTest extends TestCase
{
    public function test_minified_assets_are_built_from_current_sources(): void
    {
        $root = dirname(__DIR__, 2);
        $manifestPath = $root . '/public/assets/build-manifest.json';

        $this->assertFileExists($manifestPath, 'Run `npm run build:assets`.');

        $manifest = json_decode((string) file_get_contents($manifestPath), true, 512, JSON_THROW_ON_ERROR);
        $this->assertNotEmpty($manifest);

        foreach ($manifest as $source => $hash) {
            $sourcePath = $root . '/' . $source;
            $minPath = preg_replace('/\.(css|js)$/', '.min.$1', $sourcePath);

            $this->assertFileExists($sourcePath);
            $this->assertFileExists($minPath, "{$source} has no minified build. Run `npm run build:assets`.");

            // Hash with normalised line endings so a Windows checkout (CRLF)
            // matches the hash recorded from an LF build.
            $contents = str_replace("\r\n", "\n", (string) file_get_contents($sourcePath));

            $this->assertSame(
                $hash,
                hash('sha256', $contents),
                "{$source} changed since the last build. Run `npm run build:assets` and commit the .min file."
            );
        }
    }
}
