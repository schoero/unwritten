// Custom renderers receive the model and read it with these accessors.
export type { StoredEntity, StoredEntityKind } from "unwritten:interpreter:type-definitions/entities";
export type { Model } from "unwritten:interpreter:type-definitions/model";
export type { DeclarationId, SymbolId, TypeId } from "unwritten:interpreter:type-definitions/shared";
export type { StoredType, Type } from "unwritten:interpreter:type-definitions/types";
export { EntityKind } from "unwritten:interpreter/enums/entity";
export { TypeKind } from "unwritten:interpreter/enums/type";
export type { RenderContext } from "unwritten:type-definitions/context";
export type { Renderer, RenderOutput } from "unwritten:type-definitions/renderer";
export { getEntities, getEntity, getStoredType, resolveType } from "unwritten:utils/model";
export type { EntityOfKind, ResolvedType } from "unwritten:utils/model";
