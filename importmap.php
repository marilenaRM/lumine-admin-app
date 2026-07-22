<?php

/**
 * Returns the importmap for this application.
 *
 * - "path" is a path inside the asset mapper system. Use the
 *     "debug:asset-map" command to see the full list of paths.
 *
 * - "entrypoint" (JavaScript only) set to true for any module that will
 *     be used as an "entrypoint" (and passed to the importmap() Twig function).
 *
 * The "importmap:require" command can be used to add new entries to this file.
 */
return [
    'app' => [
        'path' => './assets/app.js',
        'entrypoint' => true,
    ],
    '@hotwired/stimulus' => [
        'version' => '3.2.2',
    ],
    '@symfony/stimulus-bundle' => [
        'path' => './vendor/symfony/stimulus-bundle/assets/dist/loader.js',
    ],
    '@symfony/ux-live-component' => [
        'path' => './vendor/symfony/ux-live-component/assets/dist/live_controller.js',
    ],
    'chart.js/auto' => [
        'version' => '4.5.1',
    ],
    '@kurkle/color' => [
        'version' => '0.3.4',
    ],
    '@hotwired/turbo' => [
        'version' => '8.0.23',
    ],
    '@codemirror/state' => [
        'version' => '6.7.1',
    ],
    '@codemirror/view' => [
        'version' => '6.43.6',
    ],
    '@codemirror/commands' => [
        'version' => '6.10.4',
    ],
    '@codemirror/language' => [
        'version' => '6.12.4',
    ],
    '@codemirror/lang-javascript' => [
        'version' => '6.2.5',
    ],
    '@codemirror/lang-json' => [
        'version' => '6.0.2',
    ],
    '@codemirror/lang-html' => [
        'version' => '6.4.11',
    ],
    '@codemirror/lang-css' => [
        'version' => '6.3.1',
    ],
    '@codemirror/lang-php' => [
        'version' => '6.0.2',
    ],
    '@codemirror/lang-markdown' => [
        'version' => '6.5.0',
    ],
    '@codemirror/theme-one-dark' => [
        'version' => '6.1.3',
    ],
    '@marijn/find-cluster-break' => [
        'version' => '1.0.3',
    ],
    'style-mod' => [
        'version' => '4.1.3',
    ],
    'w3c-keyname' => [
        'version' => '2.2.8',
    ],
    'crelt' => [
        'version' => '1.0.7',
    ],
    '@lezer/common' => [
        'version' => '1.5.0',
    ],
    '@lezer/highlight' => [
        'version' => '1.2.1',
    ],
    '@lezer/javascript' => [
        'version' => '1.5.4',
    ],
    '@codemirror/autocomplete' => [
        'version' => '6.19.1',
    ],
    '@lezer/json' => [
        'version' => '1.0.3',
    ],
    '@lezer/html' => [
        'version' => '1.3.12',
    ],
    '@lezer/css' => [
        'version' => '1.1.9',
    ],
    '@lezer/php' => [
        'version' => '1.0.2',
    ],
    '@lezer/markdown' => [
        'version' => '1.5.1',
    ],
    '@lezer/lr' => [
        'version' => '1.3.14',
    ],
];
