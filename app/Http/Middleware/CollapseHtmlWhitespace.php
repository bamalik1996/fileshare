<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

/**
 * Strips Blade indentation from HTML pages.
 *
 * Every run of whitespace that contains a line break becomes a single line
 * break. Browsers treat both the same way in normal text, so nothing changes
 * on screen, but a quarter of a page's bytes were indentation, which pushed
 * the text-to-HTML ratio Semrush reports below 10%.
 *
 * <pre>, <textarea>, <script> and <style> are copied unchanged, because
 * whitespace inside them is significant. Pages that render content people
 * shared are left alone entirely: that text is theirs, and those pages are
 * not indexed anyway.
 */
class CollapseHtmlWhitespace
{
    private const PROTECTED_BLOCKS = '#(<(pre|textarea|script|style)\b[^>]*>.*?</\2\s*>)#is';

    private const SKIPPED_ROUTES = ['share.show', 'public.share.show', 'collect.show', 'room.show'];

    public function handle(Request $request, Closure $next): SymfonyResponse
    {
        $response = $next($request);

        if (! $response instanceof Response
            || ! str_contains((string) $response->headers->get('Content-Type'), 'text/html')
            || $request->routeIs(...self::SKIPPED_ROUTES)) {
            return $response;
        }

        $html = $response->getContent();
        if (! is_string($html) || $html === '') {
            return $response;
        }

        $response->setContent(self::collapse($html));

        return $response;
    }

    public static function collapse(string $html): string
    {
        $parts = preg_split(self::PROTECTED_BLOCKS, $html, -1, PREG_SPLIT_DELIM_CAPTURE);
        if ($parts === false) {
            return $html;
        }

        $out = '';
        // With two capture groups each match yields [whole block, tag name]:
        // parts go text, block, tag, text, block, tag, ...
        for ($i = 0, $n = count($parts); $i < $n; $i++) {
            $position = $i % 3;
            if ($position === 0) {
                $out .= preg_replace('/[ \t]*\R\s*/', "\n", $parts[$i]) ?? $parts[$i];
            } elseif ($position === 1) {
                $out .= $parts[$i];
            }
        }

        return $out;
    }
}
