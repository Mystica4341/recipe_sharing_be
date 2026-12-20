import { ApiProperty } from '@nestjs/swagger';

export class GoogleLoginDto {
  @ApiProperty({
    example: 'eyJhbGciOiJSUzI1NiIsImtpZCI6Ij...',
    description: 'Google Identity Services ID Token (credential) từ nút Sign in with Google',
  })
  idToken: string;
}
