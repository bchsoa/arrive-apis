import { Controller } from '@nestjs/common';
import { PartiesService } from './parties.service';

@Controller('parties')
export class PartyController {
  constructor(private readonly partiesService: PartiesService) {}
}
