<?php

namespace Tests\Feature;

use App\Http\Controllers\BlogController;
use Tests\TestCase;

class BlogInternalLinksTest extends TestCase
{
    public function test_every_blog_post_is_linked_from_at_least_three_other_posts(): void
    {
        $slugs = array_column(BlogController::getBlogs(), 'slug');
        $incoming = array_fill_keys($slugs, []);

        foreach ($slugs as $source) {
            $html = $this->get('/blog/'.$source)->assertOk()->getContent();

            foreach ($slugs as $target) {
                if ($target !== $source && str_contains($html, '/blog/'.$target.'"')) {
                    $incoming[$target][$source] = true;
                }
            }
        }

        foreach ($incoming as $target => $sources) {
            $this->assertGreaterThanOrEqual(
                3,
                count($sources),
                "/blog/{$target} is linked from only ".count($sources).' other post(s)'
            );
        }
    }

    public function test_post_page_shows_previous_and_next_articles(): void
    {
        $blogs = BlogController::getBlogs();

        $this->get('/blog/'.$blogs[1]['slug'])
            ->assertOk()
            ->assertSee('Previous article')
            ->assertSee('Next article')
            ->assertSee('/blog/'.$blogs[0]['slug'], false)
            ->assertSee('/blog/'.$blogs[2]['slug'], false);
    }

    public function test_unknown_slug_returns_404(): void
    {
        $this->get('/blog/does-not-exist')->assertNotFound();
    }
}
