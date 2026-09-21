<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use App\Entity\LeaveRequest;
use App\Entity\LeaveStatus;
use LumineAdmin\Event\AfterCreate;
use LumineAdmin\Notification\NotificationService;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Contracts\Translation\TranslatorInterface;

/**
 * Reminds that a leave request recorded as pending still awaits approval. One
 * recorded as approved or rejected needs no follow-up.
 *
 * Demonstrates BKL-310: an application listener on the bundle's AfterCreate
 * event, which the admin create page dispatches after the flush, so the new id
 * is already known.
 */
#[AsEventListener]
final class LeaveRequestNotifier
{
    public function __construct(
        private readonly NotificationService $notificationService,
        private readonly TranslatorInterface $translator,
    ) {
    }

    public function __invoke(AfterCreate $event): void
    {
        $leaveRequest = $event->entity;

        if (!$leaveRequest instanceof LeaveRequest || LeaveStatus::Pending !== $leaveRequest->getStatus()) {
            return;
        }

        $this->notificationService->push($this->translator->trans('leave_request.notification.pending', [
            '%id%' => $leaveRequest->getId(),
            '%employee%' => (string) $leaveRequest->getEmployee(),
        ]));
    }
}
