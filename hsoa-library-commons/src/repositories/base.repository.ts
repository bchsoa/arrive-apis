import {
  Repository,
  FindOptionsWhere,
  FindManyOptions,
  FindOneOptions,
  DeepPartial,
  SaveOptions,
  UpdateResult,
} from 'typeorm';

/**
 * Base repository that automatically filters out soft-deleted records.
 * Provides methods to work with entities that have a 'deleted' boolean field.
 *
 * @template T - Entity type that must have a 'deleted' boolean property
 */
export class BaseRepository<T extends { deleted: boolean }> {
  constructor(private readonly repository: Repository<T>) {}

  /**
   * Finds entities matching the given options, excluding soft-deleted records.
   * To include soft-deleted records, use findWithDeleted() instead.
   */
  async find(options?: FindManyOptions<T>): Promise<T[]> {
    return this.repository.find({
      ...options,
      where: this.addDeletedFilter(options?.where),
    });
  }

  /**
   * Finds first entity matching the given options, excluding soft-deleted records.
   * To include soft-deleted records, use findOneWithDeleted() instead.
   */
  async findOne(options: FindOneOptions<T>): Promise<T | null> {
    return this.repository.findOne({
      ...options,
      where: this.addDeletedFilter(options.where),
    });
  }

  /**
   * Finds entities matching the given options, INCLUDING soft-deleted records.
   * Use this when you need to query deleted records.
   */
  async findWithDeleted(options?: FindManyOptions<T>): Promise<T[]> {
    return this.repository.find(options);
  }

  /**
   * Finds first entity matching the given options, INCLUDING soft-deleted records.
   * Use this when you need to query a deleted record.
   */
  async findOneWithDeleted(options: FindOneOptions<T>): Promise<T | null> {
    return this.repository.findOne(options);
  }

  /**
   * Saves the given entity to the database.
   */
  async save(entity: DeepPartial<T>, options?: SaveOptions): Promise<T> {
    return this.repository.save(entity, options);
  }

  /**
   * Creates a new entity instance but does not persist it.
   */
  create(entityLike: DeepPartial<T>): T {
    return this.repository.create(entityLike);
  }

  /**
   * Updates entity by id or conditions. Does not check if entity is soft-deleted.
   * Use this for soft-delete operations where you want to update deleted records.
   */
  async update(
    criteria: string | string[] | number | number[] | FindOptionsWhere<T>,
    partialEntity: DeepPartial<T>,
  ): Promise<UpdateResult> {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    return this.repository.update(criteria as any, partialEntity as any);
  }

  /**
   * Creates a QueryBuilder for more complex queries.
   * Note: This does NOT automatically filter soft-deleted records.
   * You must manually add .where('alias.deleted = :deleted', { deleted: false })
   */
  createQueryBuilder(alias: string) {
    return this.repository.createQueryBuilder(alias);
  }

  /**
   * Gets the underlying TypeORM repository.
   * Use this when you need direct access to repository methods.
   */
  getRepository(): Repository<T> {
    return this.repository;
  }

  /**
   * Helper method to add deleted filter to where clause
   */
  private addDeletedFilter(
    where?: FindOptionsWhere<T> | FindOptionsWhere<T>[],
  ): FindOptionsWhere<T> | FindOptionsWhere<T>[] {
    if (!where) {
      return { deleted: false } as FindOptionsWhere<T>;
    }

    if (Array.isArray(where)) {
      return where.map((condition) => ({
        ...condition,
        deleted: false,
      })) as FindOptionsWhere<T>[];
    }

    return {
      ...where,
      deleted: false,
    } as FindOptionsWhere<T>;
  }
}
