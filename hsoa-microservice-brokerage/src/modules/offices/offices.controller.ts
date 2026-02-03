import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import {
  GetOfficeResponse,
  GetOfficesResponse,
  OfficeOperations,
} from '@hsoa/hsoa-api-brokerage';
import { OfficesService } from './offices.service';

@Controller('/api/v1/brokerages/companies/:companyId/offices')
export class OfficesController implements OfficeOperations {
  constructor(private readonly officesService: OfficesService) {}

  @Get()
  @ApiOperation({ summary: 'Retrieve all offices for a specific company' })
  @ApiParam({
    name: 'companyId',
    description: 'The unique identifier of the company that owns the office',
  })
  @ApiResponse({
    status: 200,
    description: 'List of offices returned successfully.',
    type: GetOfficesResponse,
  })
  @ApiResponse({
    status: 404,
    description: 'No offices found for the company.',
  })
  async findAll(
    @Param('companyId') companyId: string,
  ): Promise<GetOfficesResponse> {
    return await this.officesService.findAll(companyId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a single office' })
  @ApiParam({
    name: 'companyId',
    description: 'The unique identifier of the company that owns the office',
  })
  @ApiParam({ name: 'id', description: 'The unique identifier of the office' })
  @ApiResponse({
    status: 200,
    description: 'Office found.',
    type: GetOfficeResponse,
  })
  @ApiResponse({
    status: 404,
    description: 'Office not found for the company.',
  })
  async findOne(
    @Param('companyId') companyId: string,
    @Param('id') id: string,
  ): Promise<GetOfficeResponse> {
    return await this.officesService.findOne(companyId, id);
  }
}
