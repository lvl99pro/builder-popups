<?php

/**
 * @var array<string, mixed> $props
 * @var array<int, object>   $children
 * @var YOOtheme\Builder     $builder
 */

use function YOOtheme\app;

$content = $builder->render($children);
$title = trim((string) ($props['title'] ?? '')) ?: 'Popup';

// In the customizer, show the popup inline so its content can be edited like any layout.
if (app(YOOtheme\Config::class)->get('app.isCustomizer')) {
    echo '<div class="ytp-popup-preview uk-card uk-card-default uk-card-body uk-margin" data-ytp-preview>';
    echo '<div class="uk-text-meta uk-margin-small-bottom">Popup · ' . esc_html($title) . '</div>';
    echo $content;
    echo '</div>';
    return;
}

$config = [
    'trigger' => (string) ($props['trigger'] ?? 'delay'),
    'delay' => max(0, (int) ($props['delay'] ?? 3)),
    'scroll' => min(100, max(0, (int) ($props['scroll'] ?? 50))),
    'selector' => (string) ($props['selector'] ?? ''),
    'frequency' => (string) ($props['frequency'] ?? 'session'),
    'days' => max(1, (int) ($props['days'] ?? 7)),
];

$key = 'ytp-' . substr(md5($content . $title), 0, 10);
$isBar = ($props['layout'] ?? 'modal') === 'bar';

printf(
    '<dialog class="ytp-popup%s" aria-label="%s" data-ytp-popup="%s" data-ytp-config="%s">',
    $isBar ? ' ytp-popup--bar' : '',
    esc_attr($title),
    esc_attr($key),
    esc_attr((string) wp_json_encode($config)),
);
echo '<button type="button" class="ytp-popup__close uk-modal-close-default" uk-close data-ytp-close aria-label="Close"></button>';
echo '<div class="ytp-popup__body">' . $content . '</div>';
echo '</dialog>';

// Spike only: inline the runtime once per page. The real plugin enqueues a versioned file.
static $printed = false;

if (!$printed) {
    $printed = true;
    echo '<style>' . file_get_contents(dirname(__DIR__, 3) . '/assets/popup.css') . '</style>';
    echo '<script type="module">' . file_get_contents(dirname(__DIR__, 3) . '/assets/popup.js') . '</script>';
}
