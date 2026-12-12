import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, IsUUID } from 'class-validator';

/** Upsert a (project, notificationType) -> channel routing mapping. */
export class UpsertChannelDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  integrationId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  projectId: string;

  @ApiProperty()
  @IsString()
  teamId: string;

  @ApiProperty()
  @IsString()
  channelId: string;

  @ApiProperty()
  @IsString()
  channelName: string;

  @ApiProperty()
  @IsString()
  notificationType: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

/** Upsert an application-user -> Teams-user mapping. */
export class UpsertReviewerDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  applicationUserId: string;

  @ApiProperty()
  @IsString()
  teamsUserId: string;

  @ApiProperty()
  @IsString()
  tenantId: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
