<?php

declare(strict_types=1);

namespace App\Support;

/**
 * Cache-busted URLs for files under public/.
 *
 * Static assets are served with a one-year immutable Cache-Control, so the
 * URL has to change whenever the file does. Hand-bumped `?v=N` numbers were
 * easy to forget; this appends the file's modification time instead, which
 * changes on every deploy that touches the file.
 */
final class Asset
{
    /** @var array<string, string> */
    private static array $cache = [];

    public static function url(string $path): string
    {
        $path = ltrim($path, '/');

        if (! isset(self::$cache[$path])) {
            $file = public_path($path);
            $version = is_file($file) ? (string) filemtime($file) : '0';
            self::$cache[$path] = asset($path) . '?v=' . $version;
        }

        return self::$cache[$path];
    }
}
