import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  UseInterceptors,
} from '@nestjs/common';
import {
  CreateUserRequest,
  CreateUserResponse,
  UpdateUserRequest,
  GetUsersResponse,
  GetUserResponse,
  UserOperations,
} from '@hsoa/hsoa-api-auth';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { UsersService } from './users.service';

@Controller('/api/v1/auth/users')
export class UsersController implements UserOperations {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/auth/users'))
  async create(
    @Body() request: CreateUserRequest,
  ): Promise<CreateUserResponse> {
    return await this.usersService.create(request);
  }

  @Get()
  async findAll(): Promise<GetUsersResponse> {
    return this.usersService.findAll();
  }

  @Get('email/:email')
  async findByEmail(@Param('email') email: string): Promise<GetUserResponse> {
    return this.usersService.findByEmail(email);
  }

  @Get('sub/:sub')
  async findBySub(@Param('sub') sub: string): Promise<GetUserResponse> {
    return this.usersService.findBySub(sub);
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<GetUserResponse> {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async update(
    @Param('id') id: string,
    @Body() request: UpdateUserRequest,
  ): Promise<void> {
    await this.usersService.update(id, request);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    await this.usersService.remove(id);
  }
}
