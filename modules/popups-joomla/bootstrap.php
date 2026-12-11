<?php

declare(strict_types=1);

namespace Popups\Joomla;

use YOOtheme\Builder;
use YOOtheme\Config;

// Only on Joomla: the WordPress package never ships this module, but guard anyway.
if (!class_exists(\Joomla\CMS\Factory::class)) {
    return [];
}

return [
    'actions' => [
        // Before the head is compiled, so the popup assets still reach it.
        'onBeforeRender' => [RenderSitePopups::class => '@render'],
        'onAfterRender' => [RenderSitePopups::class => '@inject'],
        // com_ajax: administrator/index.php?option=com_ajax&group=system&plugin=popups&format=html
        'onAjaxPopups' => [AdminPage::class => '@handle'],
    ],

    'services' => [
        SiteArticle::class => fn(): SiteArticle => new SiteArticle(),
        AdminPage::class => fn(SiteArticle $article): AdminPage => new AdminPage($article),
        RenderSitePopups::class => fn(SiteArticle $article, Builder $builder, Config $config): RenderSitePopups => new RenderSitePopups($article, $builder, $config),
    ],
];
