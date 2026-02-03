import { GetOfficesResponse } from './output/get.offices.response';
import { GetOfficeResponse } from './output/get.office.response';

export abstract class OfficeOperations {
  abstract findAll(companyId: string): Promise<GetOfficesResponse>;
  abstract findOne(companyId: string, id: string): Promise<GetOfficeResponse>;
}
