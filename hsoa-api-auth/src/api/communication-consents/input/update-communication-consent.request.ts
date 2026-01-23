import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpdateCommunicationConsentRequest {
  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsBoolean()
  tcpaConsentGiven?: boolean;
}
