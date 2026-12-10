<?php

namespace Tests\Unit;

use App\Http\Middleware\CollapseHtmlWhitespace;
use PHPUnit\Framework\TestCase;

class CollapseHtmlWhitespaceTest extends TestCase
{
    public function test_indentation_collapses_to_single_line_breaks(): void
    {
        $html = "<div>\n        <p>Hello   world</p>\n\n\n    <span>a</span> <b>b</b>\n</div>";

        $this->assertSame(
            "<div>\n<p>Hello   world</p>\n<span>a</span> <b>b</b>\n</div>",
            CollapseHtmlWhitespace::collapse($html)
        );
    }

    public function test_whitespace_sensitive_blocks_are_left_alone(): void
    {
        $pre = "<pre class=\"x\">\n    line one\n\n        line two\n</pre>";
        $textarea = "<textarea name=\"t\">\n  keep\n    this\n</textarea>";
        $script = "<script>\n    var a = `\n        template\n    `;\n</script>";
        $style = "<STYLE>\n    .a { color: red; }\n</STYLE>";

        $html = "<main>\n    {$pre}\n    {$textarea}\n    {$script}\n    {$style}\n</main>";

        $this->assertSame(
            "<main>\n{$pre}\n{$textarea}\n{$script}\n{$style}\n</main>",
            CollapseHtmlWhitespace::collapse($html)
        );
    }
}
