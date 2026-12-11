<?php

declare(strict_types=1);

use YOOtheme\Builder;

return [
    'extend' => [
        Builder::class => static function (Builder $builder): void {
            $builder->addType('popup', __DIR__ . '/elements/popup/element.php');
        },
    ],
];
