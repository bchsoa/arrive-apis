import { Injectable } from '@nestjs/common';

@Injectable()
export class AgentsService {
  create() {
    return 'This action adds a new agent';
  }

  findAll() {
    return `This action returns all agents`;
  }

  findOne(id: number) {
    return `This action returns a #${id} agent`;
  }

  update(id: number) {
    return `This action updates a #${id} agent`;
  }

  remove(id: number) {
    return `This action removes a #${id} agent`;
  }
}
