<?php

namespace Tests\Feature;

use Tests\TestCase;

class HomepageHeadingOrderTest extends TestCase
{
    public function test_homepage_headings_start_with_h1_and_never_skip_a_level(): void
    {
        $html = $this->get('/')->assertOk()->getContent();

        preg_match_all('/<h([1-6])[\s>]/i', $html, $matches);
        $levels = array_map('intval', $matches[1]);

        $this->assertNotEmpty($levels);
        $this->assertSame(1, $levels[0], 'The first heading on the page must be the H1.');
        $this->assertSame(1, count(array_keys($levels, 1)), 'The page must have exactly one H1.');

        foreach ($levels as $i => $level) {
            if ($i === 0) {
                continue;
            }
            $this->assertLessThanOrEqual(
                $levels[$i - 1] + 1,
                $level,
                "Heading #{$i} jumps from h{$levels[$i - 1]} to h{$level}."
            );
        }
    }
}
