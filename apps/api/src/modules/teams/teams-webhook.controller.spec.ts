import { UnauthorizedException } from '@nestjs/common';
import { ActivityVerifier } from './inbound/activity-verifier';
import { TeamsCommandService } from './teams-command.service';
import { TeamsInteractionService } from './teams-interaction.service';
import { TeamsWebhookController } from './teams-webhook.controller';

describe('TeamsWebhookController', () => {
  let verifier: { verify: jest.Mock };
  let interactions: {
    processCardAction: jest.Mock;
    processTextCommand: jest.Mock;
  };
  let controller: TeamsWebhookController;
  const commands = new TeamsCommandService();

  beforeEach(() => {
    verifier = { verify: jest.fn().mockResolvedValue({ ok: true, tenantId: 't1' }) };
    interactions = {
      processCardAction: jest.fn().mockResolvedValue({
        status: 'Processed',
        message: 'Decision recorded: Approved.',
        card: { type: 'AdaptiveCard', version: '1.5', body: [] },
      }),
      processTextCommand: jest
        .fn()
        .mockResolvedValue({ status: 'Processed', message: 'Decision recorded: Approved.' }),
    };
    controller = new TeamsWebhookController(
      verifier as unknown as ActivityVerifier,
      interactions as unknown as TeamsInteractionService,
      commands,
    );
  });

  it('verifier failure -> 401', async () => {
    verifier.verify.mockResolvedValue({ ok: false, reason: 'bad token' });
    await expect(
      controller.handleActivity({ type: 'invoke', name: 'adaptiveCard/action' }, 'Bearer x'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(interactions.processCardAction).not.toHaveBeenCalled();
  });

  it('invoke adaptiveCard/action routes to processCardAction and returns a card response', async () => {
    const activity = {
      type: 'invoke',
      name: 'adaptiveCard/action',
      id: 'a-1',
      value: { action: { data: { verb: 'approve', approvalRequestId: 'ar-1' } } },
    };
    const res = (await controller.handleActivity(activity, 'Bearer x')) as {
      statusCode: number;
      type: string;
      value: unknown;
    };
    expect(interactions.processCardAction).toHaveBeenCalledWith(activity);
    expect(res.statusCode).toBe(200);
    expect(res.type).toBe('application/vnd.microsoft.card.adaptive');
    expect(res.value).toMatchObject({ type: 'AdaptiveCard' });
  });

  it('message routes through the command parser to processTextCommand', async () => {
    const activity = { type: 'message', id: 'm-1', text: 'APPROVE AR-001' };
    const res = (await controller.handleActivity(activity)) as {
      type: string;
      text: string;
    };
    expect(interactions.processTextCommand).toHaveBeenCalledWith(
      activity,
      expect.objectContaining({ kind: 'command', verb: 'approve', requestKey: 'AR-001' }),
    );
    expect(res.type).toBe('message');
  });

  it('message with conversational text is ignored (no decision dispatched)', async () => {
    const activity = { type: 'message', id: 'm-2', text: 'thanks!' };
    const res = (await controller.handleActivity(activity)) as { text: string };
    expect(interactions.processTextCommand).not.toHaveBeenCalled();
    expect(res.text).toBe('');
  });

  it('HELP message returns command help without dispatching', async () => {
    const res = (await controller.handleActivity({
      type: 'message',
      id: 'm-3',
      text: 'HELP',
    })) as { text: string };
    expect(interactions.processTextCommand).not.toHaveBeenCalled();
    expect(res.text).toContain('APPROVE');
  });
});
