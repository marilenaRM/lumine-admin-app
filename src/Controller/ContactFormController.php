<?php

declare(strict_types=1);

namespace App\Controller;

use App\Form\ContactRequestType;
use Sensiolabs\LumineAdminBundle\Attribute\AdminAction;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Contracts\Translation\TranslatorInterface;

/**
 * Demo for BKL-256: renders a plain FormType (not tied to a resource) with
 * the public admin form theme (@LumineAdmin/form_theme.html.twig).
 *
 * Both the display (GET) and submit (POST) routes are exposed via
 * #[AdminAction], each on its own method since the attribute only accepts
 * one HTTP method. This keeps both routes registered by AdminRouteLoader
 * ahead of the bundle's generic /{resourceSlug} resource routes — a plain
 * application #[Route] on the same path would instead be registered after
 * those generic routes and get shadowed by them. It also means both
 * routes automatically get the guard_role check and navigationGroups
 * injection from AdminActionSubscriber (see docs/pages.md), so no
 * additional #[IsGranted] is needed here.
 *
 * On success, submission redirects (Post/Redirect/Get, avoids resubmission
 * on refresh); on validation failure it re-renders the form in place so
 * errors stay visible, per standard Symfony form handling.
 */
final class ContactFormController extends AbstractController
{
    public function __construct(
        private readonly TranslatorInterface $translator,
    ) {}

    #[AdminAction(
        routePath: '/contact-form',
        routeName: 'app_admin_contact_form',
    )]
    public function show(): Response
    {
        return $this->renderForm($this->createForm(ContactRequestType::class));
    }

    #[AdminAction(
        routePath: '/contact-form',
        routeName: 'app_admin_contact_submit',
        routeMethod: 'POST',
    )]
    public function submit(Request $request): Response
    {
        $form = $this->createForm(ContactRequestType::class);
        $form->handleRequest($request);

        if ($form->isSubmitted() && $form->isValid()) {
            $this->addFlash('success', $this->translator->trans('contact.flash.sent'));

            return $this->redirectToRoute('app_admin_contact_form');
        }

        return $this->renderForm($form);
    }

    private function renderForm(FormInterface $form): Response
    {
        return $this->render('admin/contact_form.html.twig', [
            'form' => $form,
        ]);
    }
}
