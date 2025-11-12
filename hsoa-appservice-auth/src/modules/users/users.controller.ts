import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Res,
  HttpCode,
  HttpStatus
} from '@nestjs/common';
import express from 'express';
import {
  CreateUserRequest,
  UpdateUserRequest,
  GetUsersResponse,
  GetUserResponse,
  UserOperations,
} from '@hsoa/hsoa-api-auth';
import { UsersService } from './users.service';

@Controller('/api/v1/auth/users')
export class UsersController implements UserOperations {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  async create(
    @Body() request: CreateUserRequest,
    @Res() res: express.Response,
  ): Promise<void> {
    const response = await this.usersService.create(request);

    res
      .status(HttpStatus.CREATED)
      .location(`/api/v1/auth/users/${response.id}`)
      .send();
  }

  @Get()
  async findAll(): Promise<GetUsersResponse> {
    return this.usersService.findAll();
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
