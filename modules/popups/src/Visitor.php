<?php

declare(strict_types=1);

namespace Popups;

/**
 * Is the current visitor logged in? Used by the Audience rule on the server. Cache-safe because
 * page caches and static exports only ever serve cached pages to visitors who are not logged in.
 */
final class Visitor
{
    public static function isLoggedIn(): bool
    {
        if (function_exists('is_user_logged_in')) {
            return is_user_logged_in();
        }

        $app = class_exists(\Joomla\CMS\Factory::class) ? \Joomla\CMS\Factory::getApplication() : null;

        if ($app instanceof \Joomla\CMS\Application\CMSApplication) {
            $user = $app->getIdentity();

            return $user !== null && !$user->guest;
        }

        return false;
    }
}
