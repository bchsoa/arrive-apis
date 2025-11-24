import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsEmail, IsOptional } from 'class-validator';

export class SendEmailRequest {
  @ApiProperty({
    description: 'To Recipients separated by semicolons',
    example: 'john.smith@gmail.com;marysmith@gmail.com',
  })
  @IsNotEmpty()
  to: string;

  @ApiProperty({
    description: 'CC Recipients separated by semicolons',
    example: 'john.smith@gmail.com;marysmith@gmail.com',
  })
  @IsOptional()
  cc?: string;

  @ApiProperty({
    description: 'BCC Recipients separated by semicolons',
    example: 'john.smith@gmail.com;marysmith@gmail.com',
  })
  @IsOptional()
  bcc?: string;

  @ApiProperty({
    description: 'ReplyTo email address',
    example: 'agentname@bhhs.com',
  })
  @IsEmail()
  replyTo?: string;

  @ApiProperty({
    description: 'Email subject line',
    example: 'Your Subject Here',
  })
  @IsNotEmpty()
  subject: string;

  @ApiProperty({
    description: 'Plain text version',
    example: 'This is the plain text version of the email.',
  })
  @IsNotEmpty()
  text: string;

  @ApiProperty({
    description: 'HTML formatted text version',
    example: '<h1>This is the HTML version of the email.</h1>',
  })
  @IsNotEmpty()
  html: string;

  @ApiProperty({
    description: 'Attachment paths separated by semicolons',
    example: '/path/to/file1.pdf;/path/to/file2.jpg',
  })
  @IsOptional()
  attachmentPaths?: string;

  @ApiProperty({
    description: 'Tracking categories separated by semicolons',
    example: 'category1;category2',
  })
  @IsOptional()
  messageCategories?: string;

  @ApiProperty({
    description: 'Associated Party Id',
    example: 'a750bfc8-c98f-406f-9fe6-3dbc2985de4a',
  })
  @IsOptional()
  partyId?: string;

  @ApiProperty({
    description: 'Disable click tracking for links in this email',
    example: false,
    required: false,
  })
  @IsOptional()
  disableClickTracking?: boolean;
}
