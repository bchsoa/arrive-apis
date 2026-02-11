import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';

@Entity('communication_consents')
@Index('idx_communication_consents_user_id', ['userId'], {
  unique: true,
})
export class CommunicationConsentEntity extends BaseEntity {
  @Column({ name: 'user_id' })
  userId: string;

  @Column({
    nullable: true,
  })
  phone: string;

  @Column({ name: 'tcpa_consent_given', default: false })
  tcpaConsentGiven: boolean;
}
