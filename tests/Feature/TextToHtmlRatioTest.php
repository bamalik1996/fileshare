<?php

namespace Tests\Feature;

use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * Semrush warns when a page's visible text is under 10% of its HTML. These
 * were the thinnest pages when the warning was fixed: shared layout script
 * moved to cached files, indentation stripped, and more text on /feedback.
 */
class TextToHtmlRatioTest extends TestCase
{
    private const MIN_RATIO = 0.10;

    public static function pages(): array
    {
        return [
            'feedback' => ['/feedback'],
            'blog index' => ['/blog'],
            'short blog post' => ['/blog/public-gallery-links'],
            'landing page' => ['/transfer-files-android-to-iphone'],
            'how it works' => ['/how-it-works'],
        ];
    }

    #[DataProvider('pages')]
    public function test_visible_text_is_at_least_ten_percent_of_the_html(string $path): void
    {
        $html = $this->get($path)->assertOk()->getContent();

        $body = preg_replace('#<(script|style|noscript|svg|template)\b.*?</\1>#is', ' ', $html);
        $body = preg_replace('#<!--.*?-->#s', ' ', $body);
        $text = html_entity_decode(preg_replace('#<[^>]+>#', ' ', $body), ENT_QUOTES | ENT_HTML5);
        $text = trim(preg_replace('/\s+/u', ' ', $text));

        $ratio = strlen($text) / strlen($html);

        $this->assertGreaterThanOrEqual(
            self::MIN_RATIO,
            $ratio,
            sprintf('%s: text is %.1f%% of %d bytes of HTML.', $path, $ratio * 100, strlen($html))
        );
    }

    public function test_layout_does_not_inline_its_site_script(): void
    {
        $html = $this->get('/feedback')->assertOk()->getContent();

        $this->assertStringContainsString('assets/js/site.min.js', $html);
        $this->assertStringNotContainsString('window.showToast = function', $html);
        $this->assertStringNotContainsString('<!--', $html);
    }
}
