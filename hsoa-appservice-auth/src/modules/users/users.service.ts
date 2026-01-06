import { Injectable, NotFoundException } from '@nestjs/common';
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
import * as crypto from 'crypto';
import { LoggerService } from '@hsoa/hsoa-library-logging';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(AuthUserEntity)
    private userRepository: Repository<AuthUserEntity>,
    @InjectRepository(UserProfileEntity)
    private userProfileRepository: Repository<UserProfileEntity>,
    private readonly logger: LoggerService,
  ) {}

  async create(request: CreateUserRequest): Promise<CreateUserResponse> {
    const existingUser = await this.userRepository.findOne({
      where: { username: request.username },
      relations: ['profile'],
    });

    if (existingUser) {
      // Update existing user with new data
      existingUser.firstName = request.firstName;
      existingUser.middleName = request.middleName;
      existingUser.lastName = request.lastName;
      existingUser.displayName = request.displayName;
      existingUser.phone = request.phone;
      existingUser.email = request.email;

      await this.userRepository.save(existingUser);

      // Update profile if it exists and address is provided
      if (existingUser.profile && request.address1) {
        existingUser.profile.address1 = request.address1;
        await this.userProfileRepository.save(existingUser.profile);
      }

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
    userProfile.address1 = request.address1;
    userProfile.address2 = request.address2;
    userProfile.city = request.city;
    userProfile.state = request.state;
    userProfile.postalCode = request.postalCode;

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
      this.logger.warn(
        `findOne: User with ID ${id} not found`,
        // eslint-disable-next-line prettier/prettier
        UsersService.name
      );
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
      this.logger.warn(
        `findOne: User with email ${email} not found`,
        // eslint-disable-next-line prettier/prettier
        UsersService.name
      );
      throw new NotFoundException(`User with email ${email} not found`);
    }

    const response = new GetUserResponse();
    response.user = convertUserEntity(user);
    return response;
  }

  async findBySub(sub: string): Promise<GetUserResponse> {
    this.logger.log(
      `findBySub called: sub=${sub}`,
      // eslint-disable-next-line prettier/prettier
      UsersService.name
    );

    const user = await this.userRepository.findOne({
      where: { sub },
      relations: ['profile'],
    });

    if (!user) {
      this.logger.warn(
        `findBySub: User with SUB ${sub} not found`,
        // eslint-disable-next-line prettier/prettier
        UsersService.name
      );
      throw new NotFoundException(`User with SUB ${sub} not found`);
    }

    this.logger.log(
      `findBySub: Found user ${user.id}`,
      // eslint-disable-next-line prettier/prettier
      UsersService.name
    );
    const response = new GetUserResponse();
    response.user = convertUserEntity(user);
    return response;
  }

  /**
   * Finds an existing user by sub, or provisions a new user (JIT provisioning).
   * If no user exists by sub but one exists by email, links the sub to that user.
   *
   * @param sub - Cognito subject identifier
   * @param email - Email from JWT
   * @param provider - Auth provider (default: 'cognito')
   */
  async findOrProvisionBySub(
    sub: string,
    email: string,
    provider: string = 'cognito',
  ): Promise<GetUserResponse> {
    this.logger.log(
      `findOrProvisionBySub called: sub=${sub}, email=${email}, provider=${provider}`,
      // eslint-disable-next-line prettier/prettier
      UsersService.name
    );

    try {
      // 1. Try to find by sub (existing authenticated user)
      let user = await this.userRepository.findOne({
        where: { sub },
        relations: ['profile'],
      });

      if (user) {
        this.logger.log(
          `Found existing user by sub: ${user.id}`,
          // eslint-disable-next-line prettier/prettier
          UsersService.name
        );
        const response = new GetUserResponse();
        response.user = convertUserEntity(user);
        return response;
      }

      // 2. Try to find by email (identity linking - user created by agent, now authenticating)
      user = await this.userRepository.findOne({
        where: { email },
        relations: ['profile'],
      });

      if (user) {
        if (!user.sub) {
          // Link Cognito identity to existing user record
          this.logger.log(
            `Linking Cognito identity to existing user: ${user.id}`,
            // eslint-disable-next-line prettier/prettier
            UsersService.name
          );
          user.sub = sub;
          user.provider = provider;
          user.verified = true;
          await this.userRepository.save(user);

          const response = new GetUserResponse();
          response.user = convertUserEntity(user);
          return response;
        }
        // If sub exists and is different, fall through to create new user
        this.logger.warn(
          `Email ${email} exists with different sub (${user.sub}), creating new user`,
          // eslint-disable-next-line prettier/prettier
          UsersService.name
        );
      }

      // 3. Create minimal user record (JIT provisioning)
      this.logger.log(
        `JIT provisioning new user: email=${email}, sub=${sub}`,
        // eslint-disable-next-line prettier/prettier
        UsersService.name
      );
      const newUser = new AuthUserEntity();
      newUser.createdBy = 'system-jit';
      newUser.provider = provider;
      newUser.sub = sub;
      newUser.email = email;
      newUser.username = email;
      newUser.password = await bcrypt.hash(crypto.randomUUID(), 10); // Placeholder, never used with Cognito
      newUser.sourceSystem = 'arrive';
      newUser.verified = true;
      newUser.enabled = true;
      // firstName, lastName, phone remain undefined (to be collected later)

      await this.userRepository.save(newUser);
      this.logger.log(
        `Created new user: ${newUser.id}`,
        // eslint-disable-next-line prettier/prettier
        UsersService.name
      );

      // Create empty profile
      const userProfile = new UserProfileEntity();
      userProfile.createdBy = 'system-jit';
      userProfile.user = newUser;
      await this.userProfileRepository.save(userProfile);
      this.logger.log(
        `Created user profile for user: ${newUser.id}`,
        // eslint-disable-next-line prettier/prettier
        UsersService.name
      );

      // Re-fetch with relations
      const savedUser = await this.userRepository.findOne({
        where: { sub },
        relations: ['profile'],
      });

      const response = new GetUserResponse();
      response.user = convertUserEntity(savedUser!);
      return response;
    } catch (error) {
      this.logger.error(
        `findOrProvisionBySub failed: sub=${sub}, email=${email}`,
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        UsersService.name
      );
      throw error;
    }
  }

  async update(id: string, request: UpdateUserRequest): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id } });

    if (!user) {
      this.logger.error(
        `User with ID ${id} not found`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        UsersService.name
      );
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
      this.logger.error(
        `User with ID ${id} not found`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        UsersService.name
      );
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    user.deleted = true;
    user.deletedAt = new Date();
    await this.userRepository.save(user);
  }
}
