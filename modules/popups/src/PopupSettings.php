<?php

declare(strict_types=1);

namespace Popups;

/**
 * Normalised popup behaviour, built from the builder element's props.
 *
 * Everything the browser runtime needs is in toConfig(); nothing here touches the CMS, so the
 * same class serves inline elements and (later) site-wide popups.
 */
final class PopupSettings
{
    public const LAYOUTS = ['modal', 'fullscreen', 'bar-bottom', 'bar-top', 'slide-in-right', 'slide-in-left'];
    public const TRIGGERS = ['load', 'delay', 'scroll', 'click', 'exit', 'visible', 'idle', 'event'];
    public const FREQUENCIES = ['always', 'session', 'days'];
    public const WIDTHS = ['small', 'default', 'large', 'expand'];
    public const DEVICES = ['desktop', 'tablet', 'mobile'];

    private const MAX_DELAY = 3600;
    private const MAX_DAYS = 365;
    private const EVENT_NAME = '/^[A-Za-z][\w:.-]{0,60}$/';

    /**
     * @param string $key storage key for frequency caps; stable across content edits
     */
    private function __construct(
        public readonly string $key,
        public readonly string $label,
        public readonly string $layout,
        public readonly string $width,
        public readonly bool $closeButton,
        public readonly bool $backdropClose,
        public readonly string $trigger,
        public readonly int $delay,
        public readonly int $scroll,
        public readonly string $selector,
        public readonly string $frequency,
        public readonly int $days,
        public readonly int $idle,
        /** DOM event name for the "event" trigger; '' when invalid or unused */
        public readonly string $event,
        public readonly UrlRules $urls,
        /** @var list<string> devices the popup may open on (evaluated in the browser) */
        public readonly array $devices,
        /** Unix time; null = no limit. Evaluated in the browser (cached pages may be stale). */
        public readonly ?int $start,
        public readonly ?int $end,
    ) {}

    /**
     * @param array<string, mixed> $props builder element props
     * @param \DateTimeZone|null $timezone zone of the Start/End dates (the site's; PHP's default when null)
     */
    public static function fromProps(array $props, ?\DateTimeZone $timezone = null): self
    {
        $label = self::text($props['title'] ?? '');
        $trigger = self::oneOf($props['trigger'] ?? null, self::TRIGGERS, 'delay');
        $selector = self::text($props['selector'] ?? '');

        // A click trigger without a selector could never open: fall back to a manual-only popup
        // (opened by [data-popups-open] links) by keeping trigger "click" and an empty selector.
        $frequency = $trigger === 'click'
            ? 'always'
            : self::oneOf($props['frequency'] ?? null, self::FREQUENCIES, 'session');

        $settings = [
            'layout' => self::oneOf($props['layout'] ?? null, self::LAYOUTS, 'modal'),
            'trigger' => $trigger,
            'delay' => self::clamp($props['delay'] ?? 3, 0, self::MAX_DELAY),
            'scroll' => self::clamp($props['scroll'] ?? 50, 0, 100),
            'selector' => $selector,
            'frequency' => $frequency,
            'days' => self::clamp($props['days'] ?? 7, 1, self::MAX_DAYS),
            'idle' => self::clamp($props['idle'] ?? 30, 1, self::MAX_DELAY),
            'event' => self::eventName($props['event'] ?? ''),
        ];

        return new self(
            key: self::key(self::text($props['popup_key'] ?? ''), $label, $settings),
            label: $label !== '' ? $label : 'Popup',
            layout: $settings['layout'],
            width: self::oneOf($props['width'] ?? null, self::WIDTHS, 'default'),
            closeButton: self::bool($props['close_button'] ?? true),
            backdropClose: self::bool($props['backdrop_close'] ?? true),
            trigger: $trigger,
            delay: $settings['delay'],
            scroll: $settings['scroll'],
            selector: $selector,
            frequency: $frequency,
            days: $settings['days'],
            idle: $settings['idle'],
            event: $settings['event'],
            urls: new UrlRules(self::text($props['show_on'] ?? ''), self::text($props['hide_on'] ?? '')),
            devices: array_values(array_filter(
                self::DEVICES,
                static fn(string $device): bool => self::bool($props["device_{$device}"] ?? true),
            )),
            start: self::time($props['start'] ?? null, $timezone),
            end: self::time($props['end'] ?? null, $timezone),
        );
    }

    /**
     * Server-side decision, safe under page cache: URL rules (the URL is the cache key) and an
     * end date already in the past. Device and start date are left to the browser.
     */
    public function renderableAt(string $path, int $now): bool
    {
        if ($this->devices === [] || ($this->end !== null && $this->end <= $now)) {
            return false;
        }

        return $this->urls->allows($path);
    }

    /** Modal layouts block the page (showModal); bars and slide-ins leave it usable. */
    public function isModal(): bool
    {
        return in_array($this->layout, ['modal', 'fullscreen'], true);
    }

    /**
     * Data for the browser runtime. Only behaviour: no content, no secrets.
     *
     * @return array{key: string, layout: string, modal: bool, trigger: string, delay: int, scroll: int, selector: string, idle: int, event: string, frequency: string, days: int, backdropClose: bool, devices: list<string>, start: int|null, end: int|null}
     */
    public function toConfig(): array
    {
        return [
            'key' => $this->key,
            'layout' => $this->layout,
            'modal' => $this->isModal(),
            'trigger' => $this->trigger,
            'delay' => $this->delay,
            'scroll' => $this->scroll,
            'selector' => $this->selector,
            'idle' => $this->idle,
            'event' => $this->event,
            'frequency' => $this->frequency,
            'days' => $this->days,
            'backdropClose' => $this->backdropClose,
            'devices' => $this->devices,
            // Milliseconds, for Date.now() in the browser.
            'start' => $this->start !== null ? $this->start * 1000 : null,
            'end' => $this->end !== null ? $this->end * 1000 : null,
        ];
    }

    /**
     * Key for the browser's frequency caps.
     *
     * A user-set key wins (changing it shows the popup again to everyone). Otherwise it is derived
     * from the label and behaviour, never from the rendered content: dynamic content or an edited
     * headline must not reset the caps.
     *
     * @param array<string, int|string> $settings
     */
    private static function key(string $custom, string $label, array $settings): string
    {
        if ($custom !== '') {
            $slug = strtolower((string) preg_replace('/[^A-Za-z0-9_-]+/', '-', $custom));
            $slug = trim($slug, '-');

            if ($slug !== '') {
                return 'popups-' . substr($slug, 0, 40);
            }
        }

        return 'popups-' . substr(hash('sha256', $label . "\0" . serialize($settings)), 0, 12);
    }

    private static function eventName(mixed $value): string
    {
        $name = self::text($value);

        return preg_match(self::EVENT_NAME, $name) === 1 ? $name : '';
    }

    /** @param list<string> $allowed */
    private static function oneOf(mixed $value, array $allowed, string $default): string
    {
        return is_string($value) && in_array($value, $allowed, true) ? $value : $default;
    }

    private static function clamp(mixed $value, int $min, int $max): int
    {
        $int = is_numeric($value) ? (int) $value : $min;

        return max($min, min($max, $int));
    }

    private static function text(mixed $value): string
    {
        return is_scalar($value) ? trim((string) $value) : '';
    }

    /**
     * Builder `datetime` values ("2030-01-01 10:00") are wall-clock times in the site's zone. The
     * core Countdown uses strtotime(), i.e. PHP's zone (UTC on WordPress); this reads them in the
     * site's zone instead, so "10:00" means 10:00 where the editor is.
     */
    private static function time(mixed $value, ?\DateTimeZone $timezone): ?int
    {
        $text = self::text($value);

        if ($text === '') {
            return null;
        }

        try {
            return (new \DateTimeImmutable($text, $timezone))->getTimestamp();
        } catch (\Exception) {
            return null;
        }
    }

    private static function bool(mixed $value): bool
    {
        return !in_array($value, [false, 0, '0', '', 'false', null], true);
    }
}
