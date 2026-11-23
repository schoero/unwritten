import {
  convertCircularEntityToAnchor,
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
import { registerAnonymousAnchor } from "unwritten:renderer/markup/registry/registry";
import { getSectionType, pluralizeEntityKind } from "unwritten:renderer/markup/types-definitions/sections.js";
import { filterExportableEntities } from "unwritten:renderer/markup/utils/filter";
import { sortExportableEntities } from "unwritten:renderer/markup/utils/sort";
import {
  isCircularEntity,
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

import type {
  Entity,
  ExportableEntity,
  ExportableEntityKinds,
  LinkableEntity
} from "unwritten:interpreter:type-definitions/entities";
import type { MarkupRenderContext } from "unwritten:renderer:markup/types-definitions/markup";
import type { ListNode } from "unwritten:renderer:markup/types-definitions/nodes";
import type {
  ConvertedCategoryForDocumentation,
  ConvertedCategoryForTableOfContents,
  ConvertedEntitiesForDocumentation,
  ConvertedEntitiesForTableOfContents
} from "unwritten:renderer:markup/types-definitions/renderer";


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
  } else if(isCircularEntity(entity)){
    return convertCircularEntityToAnchor(ctx, entity, displayName);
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


export function convertEntityForDocumentation(ctx: MarkupRenderContext, entity: ExportableEntity): ConvertedEntitiesForDocumentation {

  if(isFunctionEntity(entity)){
    return convertFunctionLikeEntityForDocumentation(ctx, entity);
  } else if(isInterfaceEntity(entity)){
    return convertInterfaceEntityForDocumentation(ctx, entity);
  } else if(isVariableEntity(entity)){
    return convertVariableEntityForDocumentation(ctx, entity);
  } else if(isNamespaceEntity(entity)){
    return convertNamespaceEntityForDocumentation(ctx, entity);
  } else if(isTypeAliasEntity(entity)){
    return convertTypeAliasEntityForDocumentation(ctx, entity);
  } else if(isEnumEntity(entity)){
    return convertEnumEntityForDocumentation(ctx, entity);
  } else if(isClassEntity(entity)){
    return convertClassEntityForDocumentation(ctx, entity);
  } else if(isExportAssignmentEntity(entity)){
    return convertExportAssignmentEntityForDocumentation(ctx, entity);
  } else if(isModuleEntity(entity)){
    return convertModuleEntityForDocumentation(ctx, entity);
  }

  throw new RangeError(`Unknown entity kind: ${(<Entity>entity).kind}`);

}


export function convertToMarkupAST(ctx: MarkupRenderContext, entities: ExportableEntity[]) {

  const sortedEntities = sortExportableEntities(ctx, entities);
  const filteredEntities = filterExportableEntities(ctx, sortedEntities);

  const tableOfContents = createTableOfContents(ctx, filteredEntities);
  const documentation = createDocumentation(ctx, filteredEntities);

  return {
    documentation,
    tableOfContents
  };

}


export function createTableOfContents(ctx: MarkupRenderContext, entities: ExportableEntity[]): ListNode<ConvertedCategoryForTableOfContents[]> {

  const tableOfContents: ConvertedCategoryForTableOfContents[] = [];

  for(const entitiesOfKind of groupEntitiesByKind(entities)){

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


export function createDocumentation(ctx: MarkupRenderContext, entities: ExportableEntity[]): ConvertedCategoryForDocumentation[] {

  const documentation: ConvertedCategoryForDocumentation[] = [];

  for(const entitiesOfKind of groupEntitiesByKind(entities)){

    const kind = entitiesOfKind[0].kind;
    const sectionName = getSectionType(pluralizeEntityKind(kind));

    assert(sectionName, `No section name found for entity kind: ${kind}`);

    const categoryName = renderCategoryName(ctx, entitiesOfKind);
    const categoryAnchor = registerAnonymousAnchor(ctx, categoryName);
    const convertedEntities = entitiesOfKind.map(entity => convertEntityForDocumentation(ctx, entity));

    documentation.push(
      createSectionNode(
        sectionName,
        createTitleNode(categoryName, categoryAnchor, ...convertedEntities)
      )
    );

  }

  return documentation;

}


function groupEntitiesByKind(entities: ExportableEntity[]): ExportableEntity[][] {

  const groups = entities.reduce((groups, entity) => {
    const group = groups.get(entity.kind) ?? [];
    group.push(entity);
    return groups.set(entity.kind, group);
  }, new Map<ExportableEntityKinds, ExportableEntity[]>());

  return [...groups.values()];

}
