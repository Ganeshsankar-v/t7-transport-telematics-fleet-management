import { Injectable, Logger } from '@nestjs/common';
import { TeamsNotificationService } from '../teams/teams-notification.service';
import { RecoveryEvent } from './entities/recovery-event.entity';
import { RecoveryStatus, STATUS_NOTIFICATION } from './recovery.types';

/**
 * Maps the recovery lifecycle onto the EXISTING Teams delivery pipeline
 * (request §8 — reuse, do not build a second notification system). Each status
 * change that has a mapped event (STATUS_NOTIFICATION) emits one Teams card
 * through TeamsNotificationService; the delivery is queued + retried by the
 * existing pipeline.
 *
 * ESCALATED uses the `escalation` card; every other mapped status uses
 * `generalNotification`. A recovery event with no resolved project is NOT
 * routable (notifications route by project+type), so it is skipped with a log —
 * the state write and audit row still stand.
 */
@Injectable()
export class RecoveryNotificationService {
  private readonly logger = new Logger(RecoveryNotificationService.name);

  constructor(private readonly notifications: TeamsNotificationService) {}

  async notify(event: RecoveryEvent, status: RecoveryStatus): Promise<void> {
    const mapped = STATUS_NOTIFICATION[status];
    if (!mapped) return; // No Teams event for this status (e.g. APPROVED).

    if (!event.projectId) {
      this.logger.debug(
        `Recovery ${event.id} (${status}) has no project — skipping Teams route.`,
      );
      return;
    }

    const facts = [
      { title: 'Failure type', value: event.failureType },
      { title: 'Source', value: event.source },
      { title: 'Status', value: status },
      { title: 'Attempt', value: `${event.attempt}/${event.maxAttempts}` },
    ];
    if (event.responsibleRole)
      facts.push({ title: 'Owner', value: event.responsibleRole });
    if (event.ticketRef)
      facts.push({ title: 'Ticket', value: event.ticketRef });
    if (event.prRef) facts.push({ title: 'PR', value: event.prRef });

    // summary/detail are untrusted (log-derived) text — passed as display data
    // only, never interpreted.
    const text = event.summary ?? mapped.title;

    if (status === 'ESCALATED') {
      await this.notifications.sendNotification({
        projectId: event.projectId,
        notificationType: 'escalation',
        payload: {
          title: mapped.title,
          subject: `Recovery ${event.eventId} (${event.failureType})`,
          severity: 'High',
          escalatedTo: 'Human operator',
          detail: text,
        },
      });
      return;
    }

    await this.notifications.sendNotification({
      projectId: event.projectId,
      notificationType: 'generalNotification',
      payload: {
        title: mapped.title,
        text,
        facts,
      },
    });
  }
}
