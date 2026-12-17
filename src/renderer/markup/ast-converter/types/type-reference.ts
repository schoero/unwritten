import { TypeKind } from "unwritten:interpreter/enums/type";
import { renderNode } from "unwritten:renderer/index";
import {
  convertStoredTypeMultiline,
  convertTypeForInlineType
} from "unwritten:renderer/markup/ast-converter/shared/type";
import {
  documentReferencedType,
  isDocumentableTypeEntity,
  isTargetReferencedByName
} from "unwritten:renderer/markup/utils/documentation";
import { createAnchorNode, createLinkNode } from "unwritten:renderer/markup/utils/nodes";
import { encapsulate } from "unwritten:renderer/markup/utils/renderer";
import { convertTypeArguments } from "unwritten:renderer/markup/utils/type-arguments";
import { isMultilineType } from "unwritten:renderer/markup/utils/types";
import { getRenderConfig } from "unwritten:renderer/utils/config";
import { isUnresolvedType } from "unwritten:typeguards/types";
import { getEntity, resolveType } from "unwritten:utils/model";

import type { Name } from "unwritten:interpreter:type-definitions/jsdoc";
import type { SymbolId } from "unwritten:interpreter:type-definitions/shared";
import type { Type, TypeReferenceType } from "unwritten:interpreter:type-definitions/types";
import type { MarkupRenderContext } from "unwritten:renderer:markup/types-definitions/markup";
import type { ASTNode } from "unwritten:renderer:markup/types-definitions/nodes";
import type {
  ConvertedTypeReferenceTypeInline,
  ConvertedTypeReferenceTypeMultiline
} from "unwritten:renderer:markup/types-definitions/renderer";


// A reference without a documented target, like `Exclude<Union, undefined>`, has no section to link to, so its result is what a reader needs. A result that needs an expansion is shown there instead, and an unresolved result only has a name, which the written reference states better.
export function convertTypeReferenceTypeInline(ctx: MarkupRenderContext, typeReferenceType: TypeReferenceType): ConvertedTypeReferenceTypeInline {

  if(!isTargetReferencedByName(ctx, typeReferenceType.target)){
    const storedType = resolveType(ctx.model, typeReferenceType);
    if(!isUnresolvedType(storedType) && !isMultilineType(ctx, storedType)){
      return convertTypeForInlineType(ctx, storedType);
    }
  }

  return convertReferenceByName(ctx, typeReferenceType.name, typeReferenceType.target, typeReferenceType.typeArguments);

}


// Only a reference without a documented target shows the structure of its type. Every other reference links to the section of its target.
export function convertTypeReferenceTypeMultiline(ctx: MarkupRenderContext, typeReferenceType: TypeReferenceType): ConvertedTypeReferenceTypeMultiline | undefined {

  if(isTargetReferencedByName(ctx, typeReferenceType.target)){
    return;
  }

  return convertStoredTypeMultiline(ctx, typeReferenceType);

}


export function convertReferenceByName(ctx: MarkupRenderContext, name: Name, target: SymbolId | undefined, typeArguments: Type[] | undefined): ASTNode {

  const renderConfig = getRenderConfig(ctx);

  const encapsulatedName = encapsulate(name, renderConfig.typeEncapsulation);

  const convertedName = isTargetReferencedByName(ctx, target)
    ? convertTarget(ctx, name, target, encapsulatedName)
    : convertExternalName(ctx, name, encapsulatedName);

  const convertedTypeArguments = typeArguments && typeArguments.length > 0 &&
    convertTypeArguments(ctx, typeArguments);

  return [
    convertedName,
    convertedTypeArguments
  ];

}


function convertTarget(ctx: MarkupRenderContext, name: Name, target: SymbolId, encapsulatedName: ASTNode): ASTNode {

  const entity = getEntity(ctx.model, target);

  if(isDocumentableTypeEntity(entity) && !documentReferencedType(ctx, entity)){
    return encapsulatedName;
  }

  return createAnchorNode(name, target, renderNode(ctx, encapsulatedName));

}


function convertExternalName(ctx: MarkupRenderContext, name: Name, encapsulatedName: ASTNode): ASTNode {

  const externalLink = ctx.config.externalTypes[name] ??
    (name === "Array" ? ctx.config.externalTypes[TypeKind.Array] : undefined);

  return externalLink
    ? createLinkNode(encapsulatedName, externalLink)
    : encapsulatedName;
}
