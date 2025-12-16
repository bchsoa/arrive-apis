import { ApiProperty } from '@nestjs/swagger';

export class UploadDocumentToS3Response {
  @ApiProperty({
    description: 'S3 key/path of the uploaded document',
    example: 'documents/2025/019b136e-2e36-7030-9716-780e1c9a8bd0/envelope.pdf',
  })
  key: string;

  @ApiProperty({
    description: 'S3 bucket name where the document is stored',
    example: 'my-documents-bucket',
  })
  bucket: string;

  @ApiProperty({
    description: 'S3 URI in the format s3://bucket/key',
    example:
      's3://my-documents-bucket/documents/2025/019b136e-2e36-7030-9716-780e1c9a8bd0/envelope.pdf',
  })
  s3Uri: string;

  @ApiProperty({
    description:
      'Public HTTPS URL to access the document (if bucket is public) or signed URL',
    example:
      'https://my-documents-bucket.s3.us-east-1.amazonaws.com/documents/2025/019b136e-2e36-7030-9716-780e1c9a8bd0/envelope.pdf',
  })
  url: string;

  @ApiProperty({
    description: 'Size of the uploaded file in bytes',
    example: 204800,
  })
  size: number;

  @ApiProperty({
    description: 'Content type of the uploaded file',
    example: 'application/pdf',
  })
  contentType: string;

  @ApiProperty({
    description: 'Timestamp when the file was uploaded',
    example: '2025-12-12T18:02:46.389Z',
  })
  uploadedAt: string;

  @ApiProperty({
    description: 'ETag of the uploaded file (version identifier)',
    example: '"33a64df551425fcc55e4d42a148795d9f25f89d4"',
    required: false,
  })
  etag?: string;
}
