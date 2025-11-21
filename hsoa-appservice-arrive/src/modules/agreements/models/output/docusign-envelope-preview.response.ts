import { ApiProperty } from '@nestjs/swagger';

export class DocusignEnvelopePreviewResponse {
  @ApiProperty({
    description: 'Responsive HTML content for document preview',
    example: '<html>...</html>',
  })
  htmlPreview: string;

  @ApiProperty({
    description: 'Envelope ID',
    example: 'abc123-def456-ghi789',
  })
  envelopeId: string;
}
