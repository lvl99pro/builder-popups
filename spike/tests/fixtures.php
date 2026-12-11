<?php

/**
 * Spike fixtures, run with: wp eval-file fixtures.php
 * Creates two pages: one with a delayed modal popup (session frequency) and one with a click popup.
 * Prints the page IDs as JSON. Idempotent by slug.
 * No strict_types declaration: WP-CLI's eval-file command does not allow it here.
 */

$upsert = static function (string $slug, string $title, string $content): int {
    $existing = get_page_by_path($slug, OBJECT, 'page');
    $data = [
        'post_type' => 'page',
        'post_name' => $slug,
        'post_title' => $title,
        'post_status' => 'publish',
        'post_content' => wp_slash($content),
    ];

    if ($existing) {
        $data['ID'] = $existing->ID;
    }

    $id = wp_insert_post($data, true);

    if (is_wp_error($id)) {
        fwrite(STDERR, "insert failed for {$slug}: " . $id->get_error_message() . "\n");
        exit(1);
    }

    return (int) $id;
};

$node = static fn(string $type, array $props = [], array $children = []): array =>
    array_filter(['type' => $type, 'props' => (object) $props, 'children' => $children], static fn($v) => $v !== []);

$inner = static fn(string $text): array => [
    $node('row', [], [
        $node('column', [], [
            $node('headline', ['content' => $text, 'title_element' => 'h2', 'class' => 'ytp-test-headline']),
            $node('button', [], [$node('button_item', ['content' => 'Subscribe', 'link' => '#subscribe'])]),
        ]),
    ]),
];

$page = static fn(array $elements): string => '<!-- ' . wp_json_encode(
    $node('layout', [], [
        $node('section', ['style' => 'default'], [
            $node('row', [], [$node('column', [], $elements)]),
        ]),
    ]),
) . ' -->';

$delay = $upsert('ytp-spike-delay', 'YTP Spike Delay', $page([
    $node('headline', ['content' => 'Host page content', 'title_element' => 'h1']),
    $node('popup', [
        'title' => 'Newsletter offer',
        'layout' => 'modal',
        'trigger' => 'delay',
        'delay' => 1,
        'frequency' => 'session',
    ], $inner('POPUP-DELAY-CONTENT')),
]));

$click = $upsert('ytp-spike-click', 'YTP Spike Click', $page([
    $node('html', ['content' => '<button type="button" class="open-offer uk-button uk-button-primary">Open offer</button>']),
    $node('popup', [
        'title' => 'Click offer',
        'layout' => 'modal',
        'trigger' => 'click',
        'selector' => '.open-offer',
    ], $inner('POPUP-CLICK-CONTENT')),
]));

echo wp_json_encode(compact('delay', 'click')) . "\n";
