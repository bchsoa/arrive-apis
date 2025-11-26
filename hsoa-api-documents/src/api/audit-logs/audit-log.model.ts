export class AuditLogModel {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  deleted!: boolean;
  tableName: string;
  tablePrimaryId: string;
  action: string;
  changeSummary: string;
  oldDataJson: string;
  newDataJson: string;
}

//TODO Will eventually need action enums
