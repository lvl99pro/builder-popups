<?php

declare(strict_types=1);

namespace Popups;

use YOOtheme\Translator;

/**
 * Adds this plugin's translations to YOOtheme's Translator on `customizer.init`, before YOOtheme
 * sends its locales to the customizer (LoadConfigData, priority -20), so the builder shows the
 * Popup element's labels in the admin's language.
 */
final class CustomizerTranslations
{
    public function __construct(private readonly Translator $translator) {}

    public function handle(): void
    {
        $file = I18n::file($this->translator->getLocale());

        if ($file !== null) {
            $this->translator->addResource($file);
        }
    }
}
