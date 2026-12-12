import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

/** Body of POST /auth/set-password — a logged-in user changes their own password. */
export class SetPasswordDto {
  @ApiProperty({
    minLength: 8,
    maxLength: 72,
    description:
      'New password, 8–72 characters (72 is the bcrypt input limit). Never logged.',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;
}
