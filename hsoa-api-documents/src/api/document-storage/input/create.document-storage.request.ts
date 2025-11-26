import {
  IsString,
  IsUUID,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsUrl,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { FileType } from '../file-type.enum';
import { StorageProvider } from '../storage-provider.enum';

export class CreateDocumentStorageRequest {
  @ApiProperty({
    description: 'Document ID this storage record belongs to',
    example: 'uuid-1234',
  })
  @IsUUID()
  documentId!: string;

  @ApiProperty({
    description: 'Name of the stored file',
    example: 'document.pdf',
  })
  @IsString()
  fileName!: string;

  @ApiProperty({
    description: 'Size of the file in bytes',
    example: 102400,
  })
  @IsNumber()
  fileSize!: number;

  @ApiProperty({
    description: 'Type of file',
    enum: FileType,
    example: FileType.PDF,
  })
  @IsString()
  fileType!: FileType;

  @ApiProperty({
    description: 'Storage provider where file is stored',
    enum: StorageProvider,
    example: StorageProvider.AWS_S3,
  })
  @IsString()
  storageProviderCode!: StorageProvider;

  @ApiProperty({
    description: 'URL to access the stored file',
    example: 'https://s3.amazonaws.com/bucket/document.pdf',
  })
  @IsUrl()
  fileUrl!: string;

  @ApiProperty({
    description: 'Checksum/hash of the file for integrity verification',
    example: 'abc123def456',
  })
  @IsString()
  checksum!: string;

  @ApiProperty({
    description: 'Version number of this file',
    example: 1,
  })
  @IsNumber()
  versionNumber!: number;

  @ApiProperty({
    description: 'User who uploaded/created this storage record',
    example: 'user@example.com',
    required: false,
  })
  @IsString()
  @IsOptional()
  createdBy?: string;

  @ApiProperty({
    description: 'Whether this storage record is enabled/active',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  enabled?: boolean;
}
