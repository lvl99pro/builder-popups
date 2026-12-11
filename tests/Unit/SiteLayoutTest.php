<?php

declare(strict_types=1);

use Popups\Nesting;
use Popups\SiteLayout;

it('extracts builder JSON from stored content', function () {
    expect(SiteLayout::jsonFromContent('<!-- {"type":"layout","children":[]} -->'))->toBe('{"type":"layout","children":[]}')
        ->and(SiteLayout::jsonFromContent("\n<!--{\"type\":\"layout\"}-->\n<p>fallback</p>"))->toBe('{"type":"layout"}')
        ->and(SiteLayout::jsonFromContent('<p>Classic content</p>'))->toBeNull()
        ->and(SiteLayout::jsonFromContent(''))->toBeNull();
});

it('collects top-level popups in document order and ignores other elements', function () {
    $json = json_encode([
        'type' => 'layout',
        'children' => [
            ['type' => 'section', 'children' => [
                ['type' => 'row', 'children' => [
                    ['type' => 'column', 'children' => [
                        ['type' => 'headline', 'props' => ['content' => 'ignored']],
                        ['type' => Nesting::TYPE, 'props' => ['title' => 'A'], 'children' => [
                            ['type' => Nesting::TYPE, 'props' => ['title' => 'nested']],
                        ]],
                    ]],
                ]],
            ]],
            ['type' => 'section', 'children' => [
                ['type' => Nesting::TYPE, 'props' => ['title' => 'B']],
            ]],
        ],
    ], JSON_THROW_ON_ERROR);

    $titles = array_map(static fn(object $n): string => $n->props->title, SiteLayout::popups(json_decode($json)));

    expect($titles)->toBe(['A', 'B']);
});
