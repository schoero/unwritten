import { EntityKind } from "unwritten:interpreter/enums/entity";
import { withNamespace } from "unwritten:renderer/markup/utils/context";
import { filterExportableEntities, isRenderedEntity } from "unwritten:renderer/markup/utils/filter";
import { sortByRenderOrder } from "unwritten:renderer/markup/utils/sort";
import {
  isClassEntity,
  isEnumEntity,
  isEnumMemberEntity,
  isExportableEntity,
  isFunctionEntity,
  isInterfaceEntity,
  isModuleEntity,
  isNamespaceEntity,
  isSourceFileEntity,
  isTypeAliasEntity,
  isTypeParameterEntity
} from "unwritten:typeguards/entities";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";

import type {
  ClassEntity,
  Entity,
  EnumEntity,
  ExportableEntity,
  ExportRecord,
  InterfaceEntity,
  SourceFileEntity,
  TypeAliasEntity
} from "unwritten:interpreter:type-definitions/entities";
import type { SymbolId } from "unwritten:interpreter:type-definitions/shared";
import type { MarkupRenderContext } from "unwritten:renderer:markup/types-definitions/markup";


export type DocumentableTypeEntity =
  | ClassEntity
  | EnumEntity
  | InterfaceEntity
  | TypeAliasEntity;


export function isDocumentableTypeEntity(entity: Entity): entity is DocumentableTypeEntity {
  return isClassEntity(entity) ||
    isEnumEntity(entity) ||
    isInterfaceEntity(entity) ||
    isTypeAliasEntity(entity);
}


// The converters and the collection of exported ids must agree on what a module documents, so both use this.
export function getDocumentedExports(ctx: MarkupRenderContext, exports: ExportRecord[]): ExportableEntity[] {

  const entities = exports
    .filter(exportRecord => !ctx.namespaceIds.includes(exportRecord.symbolId))
    .map(exportRecord => getExportedEntity(ctx, exportRecord));

  return filterExportableEntities(ctx, sortByRenderOrder(ctx, entities, entity => entity));

}


export function collectExportedIds(ctx: MarkupRenderContext, sourceFiles: SourceFileEntity[]): Set<SymbolId> {

  const exportedIds = new Set<SymbolId>();

  const collect = (ctx: MarkupRenderContext, exports: ExportRecord[]) => {
    for(const entity of getDocumentedExports(ctx, exports)){
      exportedIds.add(entity.symbolId);
      if(isNamespaceEntity(entity) || isModuleEntity(entity)){
        withNamespace(ctx, entity.symbolId, ctx => collect(ctx, entity.exports));
      }
    }
  };

  sourceFiles.forEach(sourceFile => withNamespace(ctx, sourceFile.symbolId, ctx => collect(ctx, sourceFile.exports)));

  return exportedIds;

}


// Variables, functions and namespaces only have a section if an entry file exports them. Types have one unless `@internal` hides them, and a hidden type is written out where it is used, because the types that use it are still public. Enum members never have one, but their name says more than their value.
export function isTargetReferencedByName(ctx: MarkupRenderContext, target: SymbolId | undefined): target is SymbolId {

  if(target === undefined){
    return false;
  }

  const entity = getEntity(ctx.model, target);

  if(isDocumentableTypeEntity(entity)){
    return isRenderedEntity(ctx, entity);
  }

  return ctx.exportedIds.has(target) ||
    isEnumMemberEntity(entity) ||
    isTypeParameterEntity(entity);

}


// A type that no entry file exports gets a section in the current file, so that every reference to it can link.
export function documentReferencedType(ctx: MarkupRenderContext, entity: DocumentableTypeEntity): void {
  if(!ctx.exportedIds.has(entity.symbolId)){
    ctx.internalIds.add(entity.symbolId);
  }
}


function getExportedEntity(ctx: MarkupRenderContext, exportRecord: ExportRecord): ExportableEntity {

  const entity = getEntity(ctx.model, exportRecord.symbolId);

  // `import * as name from "./module"; export { name };` exports a whole module under a name.
  if(isSourceFileEntity(entity)){
    return {
      exports: entity.exports,
      kind: EntityKind.Namespace,
      name: exportRecord.name,
      symbolId: entity.symbolId
    };
  }

  assert(isExportableEntity(entity), `A ${entity.kind} can not be exported`);

  if(exportRecord.name === "default"){
    return entity;
  }

  // Functions are documented by their signatures, so the exported name has to reach them too.
  if(isFunctionEntity(entity)){
    return {
      ...entity,
      name: exportRecord.name,
      signatures: entity.signatures.map(signature => ({ ...signature, name: exportRecord.name }))
    };
  }

  return { ...entity, name: exportRecord.name };

}
