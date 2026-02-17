import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateCommunicationConsentRequest,
  UpdateCommunicationConsentRequest,
  CreateCommunicationConsentResponse,
  GetCommunicationConsentResponse,
} from '@hsoa/hsoa-api-auth';
import { CommunicationConsentEntity } from './entities/communication-consent.entity';
import { CommunicationConsentConverter } from './converters/communication-consent.converter';

@Injectable()
export class CommunicationConsentsService {
  constructor(
    @InjectRepository(CommunicationConsentEntity)
    private consentRepository: Repository<CommunicationConsentEntity>,
    private readonly communicationConsentConverter: CommunicationConsentConverter,
  ) {}

  async create(
    request: CreateCommunicationConsentRequest,
  ): Promise<CreateCommunicationConsentResponse> {
    const consent = new CommunicationConsentEntity();
    consent.createdBy = 'system';
    consent.userId = request.userId;
    consent.phone = request.phone;
    consent.tcpaConsentGiven = request.tcpaConsentGiven;

    const saved = await this.consentRepository.save(consent);

    return { id: saved.id };
  }

  async findByUserId(userId: string): Promise<GetCommunicationConsentResponse> {
    const consent = await this.consentRepository.findOne({
      where: { userId },
    });

    if (!consent) {
      throw new NotFoundException(
        `Communication consent not found for user ${userId}`,
      );
    }

    const response = new GetCommunicationConsentResponse();
    response.consent =
      this.communicationConsentConverter.convertToModel(consent);
    return response;
  }

  async update(
    userId: string,
    request: UpdateCommunicationConsentRequest,
  ): Promise<void> {
    const consent = await this.consentRepository.findOne({
      where: { userId },
    });

    if (!consent) {
      throw new NotFoundException(
        `Communication consent not found for user ${userId}`,
      );
    }

    if (request.phone !== undefined) consent.phone = request.phone;
    if (request.tcpaConsentGiven !== undefined)
      consent.tcpaConsentGiven = request.tcpaConsentGiven;

    await this.consentRepository.save(consent);
  }

  async upsertByUserId(
    userId: string,
    request: UpdateCommunicationConsentRequest,
  ): Promise<CreateCommunicationConsentResponse> {
    try {
      let consent = await this.consentRepository.findOne({
        where: { userId },
      });

      if (consent) {
        // Update existing
        if (request.phone !== undefined) consent.phone = request.phone;
        if (request.tcpaConsentGiven !== undefined)
          consent.tcpaConsentGiven = request.tcpaConsentGiven;
      } else {
        // Create new
        consent = new CommunicationConsentEntity();
        consent.createdBy = 'system';
        consent.userId = userId;
        if (request.phone === undefined) {
          throw new BadRequestException(
            'Phone is required when creating consent',
          );
        }
        consent.phone = request.phone;
        consent.tcpaConsentGiven = request.tcpaConsentGiven ?? false;
      }

      const saved = await this.consentRepository.save(consent);

      return { id: saved.id };
    } catch (error) {
      console.error('Error in upsertByUserId:', error);
      throw error;
    }
  }
}
