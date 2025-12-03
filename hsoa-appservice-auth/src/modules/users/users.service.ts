import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateUserRequest,
  UpdateUserRequest,
  CreateUserResponse,
  GetUsersResponse,
  GetUserResponse,
} from '@hsoa/hsoa-api-auth';
import { AuthUserEntity } from './entities/user.entity';
import { UserProfileEntity } from './entities/user-profile.entity';
import {
  convertUserEntity,
  convertUserEntities,
} from './converters/user.converter';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(AuthUserEntity)
    private userRepository: Repository<AuthUserEntity>,
    @InjectRepository(UserProfileEntity)
    private userProfileRepository: Repository<UserProfileEntity>,
  ) {}

  async create(request: CreateUserRequest): Promise<CreateUserResponse> {
    const existingUser = await this.userRepository.findOne({
      where: { username: request.username },
    });

    if (existingUser) {
      const response = new CreateUserResponse();
      response.id = existingUser.id;
      return response;
    }

    const user = new AuthUserEntity();
    user.createdBy = 'system';
    user.provider = request.provider;
    user.username = request.username;
    user.password = await bcrypt.hash(request.password, 10);
    user.firstName = request.firstName;
    user.middleName = request.middleName;
    user.lastName = request.lastName;
    user.displayName = request.displayName;
    user.email = request.email;
    user.phone = request.phone;
    user.sourceSystem = request.sourceSystem;
    user.sub = request.sub;
    user.verified = request.verified ?? false;
    user.enabled = request.enabled ?? true;

    await this.userRepository.save(user);

    const userProfile = new UserProfileEntity();
    userProfile.createdBy = 'system';
    userProfile.user = user;
    userProfile.address = request.address;

    await this.userProfileRepository.save(userProfile);

    const response = new CreateUserResponse();
    response.id = user.id;
    return response;
  }

  async findAll(): Promise<GetUsersResponse> {
    const users: AuthUserEntity[] = await this.userRepository.find();
    const response = new GetUsersResponse();
    response.users = convertUserEntities(users);
    return response;
  }

  async findOne(id: string): Promise<GetUserResponse> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['profile'],
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    const response = new GetUserResponse();
    response.user = convertUserEntity(user);
    return response;
  }

  async findByEmail(email: string): Promise<GetUserResponse> {
    const user = await this.userRepository.findOne({
      where: { email },
      relations: ['profile'],
    });

    if (!user) {
      throw new NotFoundException(`User with email ${email} not found`);
    }

    const response = new GetUserResponse();
    response.user = convertUserEntity(user);
    return response;
  }

  async findBySub(sub: string): Promise<GetUserResponse> {
    const user = await this.userRepository.findOne({
      where: { sub },
      relations: ['profile'],
    });

    if (!user) {
      throw new NotFoundException(`User with SUB ${sub} not found`);
    }

    const response = new GetUserResponse();
    response.user = convertUserEntity(user);
    return response;
  }

  async update(id: string, request: UpdateUserRequest): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id } });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (request.provider !== undefined) user.provider = request.provider;
    if (request.username !== undefined) user.username = request.username;
    if (request.password !== undefined) {
      user.password = await bcrypt.hash(request.password, 10);
    }
    if (request.firstName !== undefined) user.firstName = request.firstName;
    if (request.middleName !== undefined) user.middleName = request.middleName;
    if (request.lastName !== undefined) user.lastName = request.lastName;
    if (request.displayName !== undefined)
      user.displayName = request.displayName;
    if (request.email !== undefined) user.email = request.email;
    if (request.phone !== undefined) user.phone = request.phone;
    if (request.sourceSystem !== undefined)
      user.sourceSystem = request.sourceSystem;
    if (request.verified !== undefined) user.verified = request.verified;
    if (request.enabled !== undefined) user.enabled = request.enabled;

    await this.userRepository.save(user);
  }

  async remove(id: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id } });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    user.deleted = true;
    user.deletedAt = new Date();
    await this.userRepository.save(user);
  }
}
