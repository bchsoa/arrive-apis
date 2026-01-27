import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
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
    private readonly userRepository: Repository<AuthUserEntity>,
    @InjectRepository(UserProfileEntity)
    private readonly userProfileRepository: Repository<UserProfileEntity>,
    private readonly logger: LoggerService,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async create(request: CreateUserRequest): Promise<CreateUserResponse> {
    // Use database transaction to ensure user and profile are created atomically
    return await this.dataSource.transaction(async (entityManager) => {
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

      await entityManager.save(user);

      const userProfile = new UserProfileEntity();
      userProfile.createdBy = 'system';
      userProfile.user = user;
      userProfile.address1 = request.address1;
      userProfile.address2 = request.address2;
      userProfile.city = request.city;
      userProfile.state = request.state;
      userProfile.postalCode = request.postalCode;

      await entityManager.save(userProfile);

      const response = new CreateUserResponse();
      response.id = user.id;
      return response;
    });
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
        `[${UsersService.name}] - findOne: User with ID ${id} not found`,
        UsersService.name,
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
        `[${UsersService.name}] - findOne: User with email ${email} not found`,
        UsersService.name,
      );
      throw new NotFoundException(`User with email ${email} not found`);
    }

    const response = new GetUserResponse();
    response.user = convertUserEntity(user);
    return response;
  }

  async findBySub(sub: string): Promise<GetUserResponse> {
    this.logger.info(
      `[${UsersService.name}] - findBySub called: sub=${sub}`,
      UsersService.name,
    );

    const user = await this.userRepository.findOne({
      where: { sub },
      relations: ['profile'],
    });

    if (!user) {
      this.logger.warn(
        `[${UsersService.name}] - findBySub: User with SUB ${sub} not found`,
        UsersService.name,
      );
      throw new NotFoundException(`User with SUB ${sub} not found`);
    }

    this.logger.info(
      `[${UsersService.name}] - findBySub: Found user ${user.id}`,
      UsersService.name,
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
    this.logger.info(
      `[${UsersService.name}] - findOrProvisionBySub called: sub=${sub}, email=${email}, provider=${provider}`,
      UsersService.name,
    );

    // 1. Try to find by sub (existing authenticated user)
    let user = await this.userRepository.findOne({
      where: { sub },
      relations: ['profile'],
    });

    if (user) {
      if (!user.enabled) {
        this.logger.error(
          `[${UsersService.name}] - User account with email ${user.email} is disabled`,
        );
        throw new UnauthorizedException(
          `User account with email ${user.email} is disabled`,
        );
      }

      this.logger.info(
        `[${UsersService.name}] - Found existing user by sub: ${user.id}`,
        UsersService.name,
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
      if (!user.enabled) {
        this.logger.error(
          `[${UsersService.name}] - User account with email ${user.email} is disabled`,
        );
        throw new UnauthorizedException(
          `User account with email ${user.email} is disabled`,
        );
      }

      if (!user.sub) {
        // Link Cognito identity to existing user record
        this.logger.info(
          `[${UsersService.name}] - Linking Cognito identity to existing user: ${user.id}`,
          UsersService.name,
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
        `[${UsersService.name}] - Email ${email} exists with different sub (${user.sub}), creating new user`,
        UsersService.name,
      );
    }

    // 3. Create minimal user record (JIT provisioning)
    this.logger.info(
      `[${UsersService.name}] - JIT provisioning new user: email=${email}, sub=${sub}`,
      UsersService.name,
    );

    // Use database transaction to ensure user and profile are created atomically
    return await this.dataSource.transaction(async (entityManager) => {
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

      await entityManager.save(newUser);
      this.logger.info(
        `[${UsersService.name}] - Created new user: ${newUser.id}`,
        UsersService.name,
      );

      // Create empty profile
      const userProfile = new UserProfileEntity();
      userProfile.createdBy = 'system-jit';
      userProfile.user = newUser;
      await entityManager.save(userProfile);
      this.logger.info(
        `[${UsersService.name}] - Created user profile for user: ${newUser.id}`,
        UsersService.name,
      );

      // Re-fetch with relations
      const savedUser = await entityManager.findOne(AuthUserEntity, {
        where: { sub },
        relations: ['profile'],
      });

      const response = new GetUserResponse();
      response.user = convertUserEntity(savedUser!);
      return response;
    });
  }

  async update(id: string, request: UpdateUserRequest): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['profile'],
    });

    if (!user) {
      this.logger.error(
        `[${UsersService.name}] - User with ID ${id} not found`,
        undefined,
        UsersService.name,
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

    // Update profile address fields if provided
    const profile = user.profile;
    if (request.address1 !== undefined) profile.address1 = request.address1;
    if (request.address2 !== undefined) profile.address2 = request.address2;
    if (request.city !== undefined) profile.city = request.city;
    if (request.state !== undefined) profile.state = request.state;
    if (request.postalCode !== undefined)
      profile.postalCode = request.postalCode;

    await this.userProfileRepository.save(profile);
  }

  async remove(id: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id } });

    if (!user) {
      this.logger.error(
        `[${UsersService.name}] - User with ID ${id} not found`,
        undefined,
        UsersService.name,
      );
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    user.deleted = true;
    user.deletedAt = new Date();
    await this.userRepository.save(user);
  }
}
