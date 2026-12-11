<?php

declare(strict_types=1);

namespace Popups;

use YOOtheme\Builder;
use YOOtheme\Path;
use YOOtheme\Translator;

return [
    // Builder labels in the admin's language (runs before YOOtheme's LoadConfigData, priority -20).
    'events' => [
        'customizer.init' => [CustomizerTranslations::class => '@handle'],
    ],

    'services' => [
        CustomizerTranslations::class => fn(Translator $translator): CustomizerTranslations => new CustomizerTranslations($translator),
    ],

    'extend' => [
        Builder::class => function (Builder $builder): void {
            $builder->addTypePath(Path::get('./elements/*/element.php', __DIR__));
        },
    ],
];
