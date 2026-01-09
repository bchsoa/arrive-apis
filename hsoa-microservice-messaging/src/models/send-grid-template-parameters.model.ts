export class SendGridTemplateParameters {
  sendGridTemplateId: string;
  sendGridCategories: string[] = [];
  sendGridAsmGroupId: number | undefined = undefined;
  sendGridAsmGroupsToDisplay: number[] = [];

  constructor(
    sendGridTemplateId: string,
    sendGridCategories: string[] = [],
    sendGridAsmGroupId?: number,
    sendGridAsmGroupsToDisplay: number[] = [],
  ) {
    this.sendGridTemplateId = sendGridTemplateId;
    this.sendGridCategories = sendGridCategories;
    this.sendGridAsmGroupId = sendGridAsmGroupId;
    this.sendGridAsmGroupsToDisplay = sendGridAsmGroupsToDisplay;
  }
}
