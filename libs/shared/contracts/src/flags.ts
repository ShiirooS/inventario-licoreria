export const MODULE_FLAGS = [
  'module.catalog',
  'module.inventory',
  'module.purchases',
  'module.sales',
  'module.reports',
  'module.audit',
] as const;
export type ModuleFlag = (typeof MODULE_FLAGS)[number];
export type FlagMap = Record<ModuleFlag, boolean>;
