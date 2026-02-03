import { CreatePartyRequest } from './input/create.party.request';
import { DeletePartiesRequest } from './input/delete.parties.request';
import { UpdatePartyRequest } from './input/update.party.request';
import { CreatePartyResponse } from './output/create.party.response';
import { GetPartyResponse } from './output/get.party.response';
import { GetPartiesResponse } from './output/get.parties.response';

export abstract class PartyOperations {
  abstract create(request: CreatePartyRequest): Promise<CreatePartyResponse>;

  abstract findAll(): Promise<GetPartiesResponse>;

  abstract findByTransactionId(
    transactionId: string,
  ): Promise<GetPartiesResponse>;

  abstract findOne(id: string): Promise<GetPartyResponse>;

  abstract update(id: string, request: UpdatePartyRequest): Promise<void>;

  abstract remove(id: string): Promise<void>;

  abstract delete(request: DeletePartiesRequest): Promise<void>;
}
