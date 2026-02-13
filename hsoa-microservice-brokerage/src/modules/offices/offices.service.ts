import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  GetOfficesResponse,
  GetOfficeResponse,
} from '@hsoa/hsoa-api-brokerage';
import { OfficeEntity } from './entities/office.entity';
import { OfficeConverter } from './converters/office.converter';

@Injectable()
export class OfficesService {
  constructor(
    @InjectRepository(OfficeEntity)
    private officeRepository: Repository<OfficeEntity>,
    private readonly officeConverter: OfficeConverter,
  ) {}

  async findAll(companyId: string): Promise<GetOfficesResponse> {
    const offices: OfficeEntity[] = await this.officeRepository.find({
      where: { company: { id: companyId } },
    });

    if (!offices || offices.length === 0) {
      throw new NotFoundException(
        `Offices not found for company ID ${companyId}`,
      );
    }

    return {
      offices: this.officeConverter.convertManyToModels(offices),
    };
  }

  async findOne(companyId: string, id: string): Promise<GetOfficeResponse> {
    const office = await this.officeRepository.findOne({
      where: { id, company: { id: companyId } },
    });

    if (!office) {
      throw new NotFoundException(
        `Office with ID ${id} not found for company ID ${companyId}`,
      );
    }

    return {
      office: this.officeConverter.convertToModel(office),
    };
  }
}
