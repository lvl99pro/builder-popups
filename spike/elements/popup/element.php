<?php

declare(strict_types=1);

namespace YOOtheme;

// Same container flags as the core Sublayout element (`fragment`), so the builder lets the user
// nest rows, columns and elements inside the popup.
return [
    'name' => 'popup',
    'title' => 'Popup',
    'group' => 'basic',
    'icon' => '${url:images/icon.svg}',
    'iconSmall' => '${url:images/icon.svg}',
    'element' => true,
    'container' => true,
    'fragment' => true,
    'width' => 500,
    'defaults' => [
        'layout' => 'modal',
        'trigger' => 'delay',
        'delay' => 3,
        'scroll' => 50,
        'frequency' => 'session',
        'days' => 7,
    ],
    'placeholder' => [],
    'templates' => [
        'render' => __DIR__ . '/templates/template.php',
        'content' => __DIR__ . '/templates/content.php',
    ],
    'fields' => [
        'content' => ['type' => 'builder-fragment'],
        'title' => [
            'label' => 'Accessible name',
            'description' => 'Announced by screen readers when the popup opens. Required.',
        ],
        'layout' => [
            'label' => 'Layout',
            'type' => 'select',
            'options' => ['Modal' => 'modal', 'Bar (bottom)' => 'bar'],
        ],
        'trigger' => [
            'label' => 'Trigger',
            'type' => 'select',
            'options' => [
                'On page load' => 'load',
                'After a delay' => 'delay',
                'After scrolling' => 'scroll',
                'On click of a selector' => 'click',
            ],
        ],
        'delay' => [
            'label' => 'Delay (seconds)',
            'type' => 'number',
            'enable' => "trigger == 'delay'",
        ],
        'scroll' => [
            'label' => 'Scroll depth (%)',
            'type' => 'number',
            'enable' => "trigger == 'scroll'",
        ],
        'selector' => [
            'label' => 'Click selector',
            'description' => 'CSS selector of the elements that open the popup, e.g. <code>.open-offer</code>.',
            'enable' => "trigger == 'click'",
        ],
        'frequency' => [
            'label' => 'Frequency',
            'type' => 'select',
            'options' => [
                'Every page view' => 'always',
                'Once per session' => 'session',
                'Once every N days' => 'days',
            ],
            'enable' => "trigger != 'click'",
        ],
        'days' => [
            'label' => 'Days',
            'type' => 'number',
            'enable' => "trigger != 'click' && frequency == 'days'",
        ],
        'status' => '${builder.status}',
        'id' => '${builder.id}',
        'class' => '${builder.cls}',
    ],
    'fieldset' => [
        'default' => [
            'type' => 'tabs',
            'fields' => [
                [
                    'title' => 'Content',
                    'fields' => ['content', 'title'],
                ],
                [
                    'title' => 'Settings',
                    'fields' => ['layout', 'trigger', 'delay', 'scroll', 'selector', 'frequency', 'days'],
                ],
                [
                    'title' => 'Advanced',
                    'fields' => ['status', 'id', 'class'],
                ],
            ],
        ],
    ],
];
