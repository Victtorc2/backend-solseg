import { IsString, Length } from 'class-validator';

export class LoginDto {
  @IsString()
  @Length(8, 8)
  dni: string;

  @IsString()
  password1: string;

  @IsString()
  password2: string;
}
