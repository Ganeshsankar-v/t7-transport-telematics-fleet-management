import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** Body of POST /auth/login — dashboard email + password sign-in. */
export class LoginDto {
  @ApiProperty({ example: 'reviewer@example.com' })
  @IsEmail()
  @MaxLength(320)
  email: string;

  @ApiProperty({ description: 'The account password. Never logged.' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
