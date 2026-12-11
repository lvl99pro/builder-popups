<?php

declare(strict_types=1);

namespace Popups\WordPress;

use YOOtheme\Url;

/**
 * Appearance → Site-wide popups: explains the feature and opens the builder on the private page
 * (created on the first click, behind a nonce).
 */
final class AdminPage
{
    public const SLUG = 'popups-site';
    private const ACTION = 'popups_open_site_page';

    public function __construct(private readonly SitePage $page) {}

    public function register(): void
    {
        $hook = add_theme_page(
            'Site-wide popups',
            'Site-wide popups',
            'edit_theme_options',
            self::SLUG,
            [$this, 'render'],
        );

        if ($hook !== false) {
            add_action("load-{$hook}", [$this, 'handlePost']);
        }
    }

    public function handlePost(): void
    {
        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
            return;
        }

        check_admin_referer(self::ACTION);

        if (!current_user_can('edit_theme_options')) {
            wp_die('Sorry, you are not allowed to edit site-wide popups.', 403);
        }

        $post = $this->page->ensure();

        wp_safe_redirect(Url::route('customizer', [
            'site' => (string) get_permalink($post),
            'section' => 'builder',
            'return' => admin_url('themes.php?page=' . self::SLUG),
        ]));
        exit;
    }

    public function render(): void
    {
        $post = $this->page->find();

        echo '<div class="wrap"><h1>Site-wide popups</h1>';
        echo '<p>Add <strong>Popup</strong> elements to the private <em>Site-wide popups</em> page. Each popup '
            . 'appears on every page of the site unless its <strong>Rules</strong> tab limits it '
            . '(URLs, devices, start and end dates). Other elements on that page are ignored.</p>';

        if ($post !== null) {
            printf('<p>Page: <code>%s</code> (ID %d, %s).</p>', esc_html($post->post_title), $post->ID, esc_html($post->post_status));
        }

        echo '<form method="post">';
        wp_nonce_field(self::ACTION);
        submit_button($post === null ? 'Create and open in the builder' : 'Open in the builder', 'primary', 'submit', false);
        echo '</form></div>';
    }
}
