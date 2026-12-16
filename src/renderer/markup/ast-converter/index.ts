import { EntityKind } from "unwritten:interpreter/enums/entity";
import {
  convertClassEntityForDocumentation,
  convertClassEntityForTableOfContents,
  convertClassEntityToAnchor,
  convertEnumEntityForDocumentation,
  convertEnumEntityForTableOfContents,
  convertEnumEntityToAnchor,
  convertExportAssignmentEntityForDocumentation,
  convertExportAssignmentEntityForTableOfContents,
  convertExportAssignmentEntityToAnchor,
  convertFunctionLikeEntityForDocumentation,
  convertFunctionLikeEntityForTableOfContents,
  convertInterfaceEntityForDocumentation,
  convertInterfaceEntityForTableOfContents,
  convertInterfaceEntityToAnchor,
  convertModuleEntityForDocumentation,
  convertModuleEntityForTableOfContents,
  convertModuleEntityToAnchor,
  convertNamespaceEntityForDocumentation,
  convertNamespaceEntityForTableOfContents,
  convertNamespaceEntityToAnchor,
  convertParameterEntityToAnchor,
  convertPropertyEntityToAnchor,
  convertSignatureEntityToAnchor,
  convertTypeAliasEntityForDocumentation,
  convertTypeAliasEntityForTableOfContents,
  convertTypeAliasEntityToAnchor,
  convertTypeParameterEntityToAnchor,
  convertVariableEntityForDocumentation,
  convertVariableEntityForTableOfContents,
  convertVariableEntityToAnchor
} from "unwritten:renderer:markup/ast-converter/entities/index";
import { createListNode, createSectionNode, createTitleNode } from "unwritten:renderer:markup/utils/nodes";
import { renderCategoryName } from "unwritten:renderer:markup/utils/renderer";
import {
  createCurrentSourceFile,
  registerAnonymousAnchor,
  setCurrentSourceFile
} from "unwritten:renderer/markup/registry/registry";
import { getSectionType, pluralizeEntityKind } from "unwritten:renderer/markup/types-definitions/sections.js";
import { withNamespace } from "unwritten:renderer/markup/utils/context";
import {
  collectExportedIds,
  getDocumentedExports,
  isDocumentableTypeEntity
} from "unwritten:renderer/markup/utils/documentation";
import { getDestinationFilePath } from "unwritten:renderer/markup/utils/file";
import { sortByRenderOrder } from "unwritten:renderer/markup/utils/sort";
import { capitalize } from "unwritten:renderer/markup/utils/translations";
import {
  isClassEntity,
  isEnumEntity,
  isExplicitSignatureEntity,
  isExportAssignmentEntity,
  isFunctionEntity,
  isInterfaceEntity,
  isModuleEntity,
  isNamespaceEntity,
  isParameterEntity,
  isPropertyEntity,
  isTypeAliasEntity,
  isTypeParameterEntity,
  isVariableEntity
} from "unwritten:typeguards/entities";
import { assert } from "unwritten:utils/general.js";
import { getEntities, getEntity } from "unwritten:utils/model";

import type {
  Entity,
  ExportableEntity,
  ExportableEntityKinds,
  LinkableEntity,
  SourceFileEntity
} from "unwritten:interpreter:type-definitions/entities";
import type { MarkupRenderContext } from "unwritten:renderer:markup/types-definitions/markup";
import type { ASTNode, ListNode } from "unwritten:renderer:markup/types-definitions/nodes";
import type {
  ConvertedCategoryForDocumentation,
  ConvertedCategoryForTableOfContents,
  ConvertedEntitiesForDocumentation,
  ConvertedEntitiesForTableOfContents
} from "unwritten:renderer:markup/types-definitions/renderer";
import type { AnchorTarget } from "unwritten:renderer/markup/registry/registry";


interface DocumentedEntity {
  documentation: ConvertedEntitiesForDocumentation;
  entity: ExportableEntity;
}

export interface ConvertedSourceFile {
  documentation: ConvertedCategoryForDocumentation[];
  sourceFile: SourceFileEntity;
  tableOfContents: ASTNode;
  title: string;
  titleAnchor: AnchorTarget;
}


export function convertEntityToAnchor(ctx: MarkupRenderContext, entity: LinkableEntity, displayName?: string) {

  if(isExplicitSignatureEntity(entity)){
    return convertSignatureEntityToAnchor(ctx, entity, displayName);
  } else if(isInterfaceEntity(entity)){
    return convertInterfaceEntityToAnchor(ctx, entity, displayName);
  } else if(isVariableEntity(entity)){
    return convertVariableEntityToAnchor(ctx, entity, displayName);
  } else if(isNamespaceEntity(entity)){
    return convertNamespaceEntityToAnchor(ctx, entity, displayName);
  } else if(isTypeAliasEntity(entity)){
    return convertTypeAliasEntityToAnchor(ctx, entity, displayName);
  } else if(isEnumEntity(entity)){
    return convertEnumEntityToAnchor(ctx, entity, displayName);
  } else if(isClassEntity(entity)){
    return convertClassEntityToAnchor(ctx, entity, displayName);
  } else if(isExportAssignmentEntity(entity)){
    return convertExportAssignmentEntityToAnchor(ctx, entity, displayName);
  } else if(isModuleEntity(entity)){
    return convertModuleEntityToAnchor(ctx, entity, displayName);
  } else if(isParameterEntity(entity)){
    return convertParameterEntityToAnchor(ctx, entity, displayName);
  } else if(isTypeParameterEntity(entity)){
    return convertTypeParameterEntityToAnchor(ctx, entity, displayName);
  } else if(isPropertyEntity(entity)){
    return convertPropertyEntityToAnchor(ctx, entity, displayName);
  }

  throw new RangeError(`Entity is not linkable: ${(<Entity>entity).kind}`);

}

export function convertEntityForTableOfContents(ctx: MarkupRenderContext, entity: ExportableEntity): ConvertedEntitiesForTableOfContents {

  if(isFunctionEntity(entity)){
    return convertFunctionLikeEntityForTableOfContents(ctx, entity);
  } else if(isInterfaceEntity(entity)){
    return convertInterfaceEntityForTableOfContents(ctx, entity);
  } else if(isVariableEntity(entity)){
    return convertVariableEntityForTableOfContents(ctx, entity);
  } else if(isNamespaceEntity(entity)){
    return convertNamespaceEntityForTableOfContents(ctx, entity);
  } else if(isTypeAliasEntity(entity)){
    return convertTypeAliasEntityForTableOfContents(ctx, entity);
  } else if(isEnumEntity(entity)){
    return convertEnumEntityForTableOfContents(ctx, entity);
  } else if(isClassEntity(entity)){
    return convertClassEntityForTableOfContents(ctx, entity);
  } else if(isExportAssignmentEntity(entity)){
    return convertExportAssignmentEntityForTableOfContents(ctx, entity);
  } else if(isModuleEntity(entity)){
    return convertModuleEntityForTableOfContents(ctx, entity);
  }

  throw new RangeError(`Unknown entity kind: ${(<Entity>entity).kind}`);

}


export function convertEntityForDocumentation(ctx: MarkupRenderContext, entity: ExportableEntity, internal: boolean = false): ConvertedEntitiesForDocumentation {

  if(isFunctionEntity(entity)){
    return convertFunctionLikeEntityForDocumentation(ctx, entity);
  } else if(isInterfaceEntity(entity)){
    return convertInterfaceEntityForDocumentation(ctx, entity, internal);
  } else if(isVariableEntity(entity)){
    return convertVariableEntityForDocumentation(ctx, entity);
  } else if(isNamespaceEntity(entity)){
    return convertNamespaceEntityForDocumentation(ctx, entity);
  } else if(isTypeAliasEntity(entity)){
    return convertTypeAliasEntityForDocumentation(ctx, entity, internal);
  } else if(isEnumEntity(entity)){
    return convertEnumEntityForDocumentation(ctx, entity, internal);
  } else if(isClassEntity(entity)){
    return convertClassEntityForDocumentation(ctx, entity, internal);
  } else if(isExportAssignmentEntity(entity)){
    return convertExportAssignmentEntityForDocumentation(ctx, entity);
  } else if(isModuleEntity(entity)){
    return convertModuleEntityForDocumentation(ctx, entity);
  }

  throw new RangeError(`Unknown entity kind: ${(<Entity>entity).kind}`);

}


export function convertSourceFiles(ctx: MarkupRenderContext): ConvertedSourceFile[] {

  const { getFileName } = ctx.dependencies.path;

  const sourceFiles = getEntities(ctx.model, ctx.model.sourceFiles, EntityKind.SourceFile);

  ctx.exportedIds = collectExportedIds(ctx, sourceFiles);

  return sourceFiles.map(sourceFile => {

    const destination = getDestinationFilePath(ctx, sourceFiles, sourceFile);

    createCurrentSourceFile(ctx, sourceFile, destination);
    setCurrentSourceFile(ctx, sourceFile);

    const title = capitalize(getFileName(sourceFile.name, false));
    const titleAnchor = registerAnonymousAnchor(ctx, title);

    return {
      sourceFile,
      title,
      titleAnchor,
      ...convertToMarkupAST(ctx, sourceFile)
    };

  });

}


export function convertToMarkupAST(ctx: MarkupRenderContext, sourceFile: SourceFileEntity) {

  return withNamespace(ctx, sourceFile.symbolId, ctx => {

    ctx.internalIds = new Set();

    const exportedEntities = getDocumentedExports(ctx, sourceFile.exports).map(entity => ({
      documentation: convertEntityForDocumentation(ctx, entity),
      entity
    }));

    const internalEntities = convertInternalEntities(ctx);

    const documentedEntities = sortByRenderOrder(ctx, [...exportedEntities, ...internalEntities], ({ entity }) => entity);

    const documentation = createDocumentation(ctx, documentedEntities);
    const tableOfContents = createTableOfContents(ctx, documentedEntities.map(({ entity }) => entity));

    return {
      documentation,
      tableOfContents
    };

  });

}


export function createTableOfContents(ctx: MarkupRenderContext, entities: ExportableEntity[]): ListNode<ConvertedCategoryForTableOfContents[]> {

  const tableOfContents: ConvertedCategoryForTableOfContents[] = [];

  for(const entitiesOfKind of groupByKind(entities, entity => entity)){

    const categoryName = renderCategoryName(ctx, entitiesOfKind);
    const convertedEntities = entitiesOfKind.map(entity => convertEntityForTableOfContents(ctx, entity));

    tableOfContents.push(
      [
        categoryName,
        createListNode(...convertedEntities)
      ]
    );

  }

  return createListNode(...tableOfContents);

}


export function createDocumentation(ctx: MarkupRenderContext, documentedEntities: DocumentedEntity[]): ConvertedCategoryForDocumentation[] {

  const documentation: ConvertedCategoryForDocumentation[] = [];

  for(const documentedEntitiesOfKind of groupByKind(documentedEntities, ({ entity }) => entity)){

    const entitiesOfKind = documentedEntitiesOfKind.map(({ entity }) => entity);
    const kind = entitiesOfKind[0].kind;
    const sectionName = getSectionType(pluralizeEntityKind(kind));

    assert(sectionName, `No section name found for entity kind: ${kind}`);

    const categoryName = renderCategoryName(ctx, entitiesOfKind);
    const categoryAnchor = registerAnonymousAnchor(ctx, categoryName);
    const convertedEntities = documentedEntitiesOfKind.map(({ documentation }) => documentation);

    documentation.push(
      createSectionNode(
        sectionName,
        createTitleNode(categoryName, categoryAnchor, ...convertedEntities)
      )
    );

  }

  return documentation;

}


function convertInternalEntities(ctx: MarkupRenderContext): DocumentedEntity[] {

  const internalEntities: DocumentedEntity[] = [];

  // Converting an internal type can reference more of them. A set visits the entries added while it is iterated.
  for(const internalId of ctx.internalIds){

    const entity = getEntity(ctx.model, internalId);

    assert(isDocumentableTypeEntity(entity), `A ${entity.kind} can not be documented as an internal type`);

    internalEntities.push({
      documentation: convertEntityForDocumentation(ctx, entity, true),
      entity
    });

  }

  return internalEntities;

}


function groupByKind<Item>(items: Item[], entityOf: (item: Item) => ExportableEntity): Item[][] {

  const groups = items.reduce((groups, item) => {
    const kind = entityOf(item).kind;
    const group = groups.get(kind) ?? [];
    group.push(item);
    return groups.set(kind, group);
  }, new Map<ExportableEntityKinds, Item[]>());

  return [...groups.values()];

}
