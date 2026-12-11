<?php

declare(strict_types=1);

namespace Popups;

use YOOtheme\Config;

use function YOOtheme\app;

/**
 * Translations: one JSON file per locale in `languages/`, keyed by the English text, the same
 * format as YOOtheme's own customizer files. The customizer reads them through YOOtheme's
 * Translator (builder labels); PHP output (site, admin pages) through `t()`.
 */
final class I18n
{
    /** @var array<string, array<string, string>> */
    private static array $strings = [];

    public static function directory(): string
    {
        return \dirname(__DIR__) . '/languages';
    }

    /** The file for a locale such as `pt_BR`, or null when there is none. */
    public static function file(string $locale): ?string
    {
        if (preg_match('/^[a-z]{2,3}(_[A-Za-z0-9]+)*$/', $locale) !== 1) {
            return null;
        }

        $file = self::directory() . "/{$locale}.json";

        return is_file($file) ? $file : null;
    }

    /** @return array<string, string> */
    public static function strings(string $locale): array
    {
        if (!isset(self::$strings[$locale])) {
            $file = self::file($locale);
            $data = $file === null ? null : json_decode((string) file_get_contents($file), true);
            self::$strings[$locale] = \is_array($data) ? array_filter($data, 'is_string') : [];
        }

        return self::$strings[$locale];
    }

    /**
     * Translates `$text` into the site's current locale; `%name%` placeholders are replaced
     * with `$parameters` after translation. The result is NOT escaped.
     *
     * @param array<string, string|int> $parameters
     */
    public static function t(string $text, array $parameters = [], ?string $locale = null): string
    {
        $locale ??= self::locale();
        $translated = self::strings($locale)[$text] ?? $text;

        return $parameters === [] ? $translated : strtr($translated, array_map('strval', $parameters));
    }

    private static function locale(): string
    {
        try {
            return (string) app(Config::class)->get('locale.code', 'en_GB');
        } catch (\Throwable) {
            return 'en_GB';
        }
    }
}
