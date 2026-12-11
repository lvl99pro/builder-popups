<?php
/**
 * Plugin Name: YOOtheme Popup (spike)
 * Description: Spike — a "Popup" builder element that holds a nested builder layout, renders inline
 *              in the customizer and as a native <dialog> on the site.
 * Version: 0.0.1-spike
 * Requires PHP: 8.1
 * License: GPL-2.0-or-later
 */

declare(strict_types=1);

defined('ABSPATH') || exit;

// YOOtheme sets itself up on after_setup_theme (priority 10); load our module after it.
add_action(
    'after_setup_theme',
    static function (): void {
        if (!class_exists(YOOtheme\Application::class, false)) {
            return;
        }

        YOOtheme\Application::getInstance()->load(__DIR__ . '/bootstrap.php');
    },
    20,
);
