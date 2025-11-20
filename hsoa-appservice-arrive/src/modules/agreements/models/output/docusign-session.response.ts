import { ApiProperty } from '@nestjs/swagger';

export class DocusignSessionResponse {
  @ApiProperty({
    description: 'DocuSign envelope ID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  envelopeId: string;

  @ApiProperty({
    description: 'URL to open for embedded signing',
    example: 'https://demo.docusign.net/Signing/StartInSession.aspx?...',
  })
  signingUrl: string;

  @ApiProperty({
    description: 'When the signing URL expires',
    example: '2025-11-11T12:05:00Z',
  })
  expiresAt: Date;
}
