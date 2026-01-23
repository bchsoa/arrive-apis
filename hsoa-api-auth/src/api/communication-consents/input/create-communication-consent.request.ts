import { IsBoolean, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateCommunicationConsentRequest {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsBoolean()
  tcpaConsentGiven: boolean;
}
