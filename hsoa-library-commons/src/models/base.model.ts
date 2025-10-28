export class BaseModel {
  id!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt: Date | null = null;
  deleted: boolean = false;

  constructor() {
    this.id = '';
    this.createdAt = new Date();
    this.updatedAt = new Date();
    this.deletedAt = new Date();
    this.deleted = false;
  }
}
