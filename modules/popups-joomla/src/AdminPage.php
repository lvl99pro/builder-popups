<?php

declare(strict_types=1);

namespace Popups\Joomla;

use Joomla\CMS\Application\CMSApplication;
use Joomla\CMS\Factory;
use Joomla\CMS\Session\Session;
use Joomla\Database\DatabaseInterface;
use Joomla\Registry\Registry;
use YOOtheme\Url;

/**
 * Administrator page, served by com_ajax:
 *   administrator/index.php?option=com_ajax&group=system&plugin=popups&format=html
 * GET explains the feature; POST (CSRF token) creates the article if needed and opens the
 * builder on it. Linked from the plugin's settings.
 */
final class AdminPage
{
    public const URL = 'index.php?option=com_ajax&group=system&plugin=popups&format=html';

    public function __construct(private readonly SiteArticle $article) {}

    /** @param \Joomla\CMS\Event\Plugin\AjaxEvent $event */
    public function handle($event): void
    {
        $app = Factory::getApplication();

        if (!$app instanceof CMSApplication || !$app->isClient('administrator')) {
            return;
        }

        $user = $app->getIdentity();

        if ($user === null || !$user->authorise('core.edit', 'com_content') || !$user->authorise('core.edit', 'com_templates')) {
            throw new \RuntimeException('Sorry, you are not allowed to edit site-wide popups.', 403);
        }

        if ($app->getInput()->getMethod() === 'POST') {
            if (!Session::checkToken()) {
                throw new \RuntimeException('popups: invalid form token, reload the page and try again.', 403);
            }

            $app->redirect($this->customizerUrl($this->article->ensure()->id));
        }

        $event->addResult($this->page());
    }

    private function page(): string
    {
        $article = $this->article->find();
        $label = $article === null ? 'Create and open in the builder' : 'Open in the builder';
        $info = $article === null ? '' : sprintf(
            '<p>Article: <code>%s</code> (ID %d, %s).</p>',
            htmlspecialchars($article->title, ENT_QUOTES),
            $article->id,
            $article->state === 1 ? 'published' : 'unpublished',
        );

        return '<div class="p-3"><h1>Site-wide popups</h1>'
            . '<p>Add <strong>Popup</strong> elements to the unpublished <em>Site-wide popups</em> article. Each popup '
            . 'appears on every page of the site unless its <strong>Rules</strong> tab limits it '
            . '(URLs, devices, start and end dates). Other elements in that article are ignored.</p>'
            . $info
            . '<form method="post" action="' . htmlspecialchars(self::URL, ENT_QUOTES) . '">'
            . '<input type="hidden" name="' . Session::getFormToken() . '" value="1">'
            . '<button type="submit" class="btn btn-primary">' . $label . '</button>'
            . '</form></div>';
    }

    private function customizerUrl(int $id): string
    {
        $params = [
            'format' => 'html',
            // Non-SEF on purpose: valid with any router setup; the customizer only loads it.
            'site' => "/index.php?option=com_content&view=article&id={$id}",
            'return' => 'administrator/' . self::URL,
            'section' => 'builder',
        ];

        $style = $this->templateStyle();

        if ($style !== null) {
            $params = ['templateStyle' => $style] + $params;
        }

        return Url::route('customizer', $params);
    }

    /** The site template style that runs YOOtheme Pro (default style first), as YOOtheme does. */
    private function templateStyle(): ?int
    {
        $db = Factory::getContainer()->get(DatabaseInterface::class);
        $db->setQuery('SELECT id, params FROM #__template_styles WHERE client_id = 0 ORDER BY home DESC');

        foreach ($db->loadObjectList() as $style) {
            if ((new Registry($style->params))->get('yootheme')) {
                return (int) $style->id;
            }
        }

        return null;
    }
}
