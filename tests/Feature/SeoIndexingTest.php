<?php

declare(strict_types=1);

namespace Tests\Feature;

use Tests\TestCase;

/**
 * SeoIndexing must see the matched route. It used to be registered as global
 * middleware, which runs before routing, so no page ever got its noindex.
 */
class SeoIndexingTest extends TestCase
{
    public function test_private_and_placeholder_pages_are_noindexed(): void
    {
        foreach (['/auth/login', '/coming-soon'] as $uri) {
            $this->get($uri)
                ->assertOk()
                ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
                ->assertSee('<meta name="robots" content="noindex, nofollow">', false);
        }
    }

    public function test_public_pages_stay_indexable(): void
    {
        foreach (['/', '/airdrop-for-pc'] as $uri) {
            $this->get($uri)
                ->assertOk()
                ->assertHeaderMissing('X-Robots-Tag')
                ->assertSee('<meta name="robots" content="index, follow">', false);
        }
    }

    public function test_sitemap_excludes_coming_soon(): void
    {
        $this->get('/sitemap.xml')
            ->assertOk()
            ->assertDontSee('/coming-soon', false);
    }
}
