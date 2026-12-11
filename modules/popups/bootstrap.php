<?php

declare(strict_types=1);

namespace Popups;

use YOOtheme\Builder;
use YOOtheme\Path;

return [
    'extend' => [
        Builder::class => function (Builder $builder): void {
            $builder->addTypePath(Path::get('./elements/*/element.php', __DIR__));
        },
    ],
];
