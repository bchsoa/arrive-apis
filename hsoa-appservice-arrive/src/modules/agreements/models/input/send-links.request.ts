import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class BuyerDeliveryPreference {
  @ApiProperty({
    description: 'Party ID (UUID) for the buyer',
    example: '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93',
  })
  @IsNotEmpty()
  @IsUUID()
  partyId: string;

  @ApiProperty({
    description: 'Whether to send via email',
    example: true,
  })
  @IsBoolean()
  sendEmail: boolean;

  @ApiProperty({
    description: 'Whether to send via SMS',
    example: false,
  })
  @IsBoolean()
  sendSms: boolean;
}

export class SendLinksRequest {
  @ApiProperty({
    description: 'Delivery preferences for each buyer',
    type: [BuyerDeliveryPreference],
    isArray: true,
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BuyerDeliveryPreference)
  deliveries: BuyerDeliveryPreference[];
}
