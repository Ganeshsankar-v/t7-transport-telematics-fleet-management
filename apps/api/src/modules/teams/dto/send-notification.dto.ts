import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { CARD_TYPES, CardType } from '../cards';

/** Generic notification request: pick a card type and supply its payload. */
export class SendNotificationDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  projectId: string;

  @ApiProperty({
    enum: CARD_TYPES,
    description: 'Card template / notification type.',
  })
  @IsIn(CARD_TYPES)
  notificationType: CardType;

  @ApiProperty({
    type: Object,
    description: 'Fields for the chosen card template (title, text, facts, …).',
  })
  @IsObject()
  payload: Record<string, unknown>;

  @ApiPropertyOptional({
    description:
      'Override routing: send to this Teams channel id instead of the ' +
      'project/type mapping.',
  })
  @IsOptional()
  @IsString()
  channelId?: string;
}
