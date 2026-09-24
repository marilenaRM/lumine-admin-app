<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use App\Entity\Order;
use App\Entity\OrderStatus;
use Doctrine\Bundle\DoctrineBundle\Attribute\AsDoctrineListener;
use Doctrine\ORM\Event\PreUpdateEventArgs;
use Doctrine\ORM\Events;
use LumineAdmin\Notification\NotificationService;
use Symfony\Component\HttpFoundation\Exception\SessionNotFoundException;
use Symfony\Contracts\Translation\TranslatorInterface;

/**
 * Pushes a notification when an order transitions to the cancelled status.
 *
 * BKL-260. An admin cancels an order either with the `cancelOrder` ModalAction
 * of OrderResource or through the status field of the order edit form. Only a
 * Doctrine `preUpdate` listener sees that transition on both paths:
 * - the ModalAction write dispatches none of the bundle's `LumineAdmin\Event\*`
 *   events, which cover the single-record create, edit, delete and replicate
 *   actions only;
 * - on the edit form, `BeforeUpdate` is dispatched once the submitted values
 *   are already on the entity, so no bundle event carries the previous status;
 * - the ModalAction `before()`/`after()` hooks could reach NotificationService
 *   (OrderResource is an autowired service and its hooks already call
 *   `$this->logger`), but they only run on the ModalAction path.
 * The `preUpdate` changeset holds the old and the new status on either path.
 * LeaveRequestNotifier shows a bundle event consumed by an application
 * listener (BKL-310).
 *
 * BKL-340: the message is translated when pushed, in the locale of the
 * cancelling request, because NotificationService::push() stores the string
 * as-is and the bell prints it back raw.
 */
#[AsDoctrineListener(event: Events::preUpdate)]
final class OrderCancellationNotifier
{
    public function __construct(
        private readonly NotificationService $notificationService,
        private readonly TranslatorInterface $translator,
    ) {
    }

    public function preUpdate(PreUpdateEventArgs $args): void
    {
        $order = $args->getObject();

        if (!$order instanceof Order || !$args->hasChangedField('status')) {
            return;
        }

        // The changeset's new value is the enum's backing value (a string), not
        // the enum itself — Doctrine ORM reads an `enumType` column through
        // EnumPropertyAccessor::getValue() — so comparing it against
        // OrderStatus::Cancelled here is always false. The entity already
        // holds the new value as a real enum at this point, so it is the
        // reliable source.
        if (OrderStatus::Cancelled !== $order->getStatus()) {
            return;
        }

        // Already-cancelled orders never re-enter this branch: `status` would
        // not appear in the changeset unless its value actually changes.
        try {
            $this->notificationService->push(
                $this->translator->trans('order.notification.cancelled', ['%id%' => $order->getId() ?? 0]),
                'warning',
            );
        } catch (SessionNotFoundException) {
            // No HTTP session available (e.g. CLI fixtures, console commands).
            // The notification is a UX nicety, not a domain requirement — the
            // order cancellation itself must not fail because of it.
        }
    }
}
