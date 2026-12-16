import { TypeKind } from "unwritten:interpreter/enums/type";
import { assert } from "unwritten:utils:general";

import type { StoredEntity, StoredEntityKind } from "unwritten:interpreter:type-definitions/entities";
import type { Model } from "unwritten:interpreter:type-definitions/model";
import type { SymbolId, TypeId } from "unwritten:interpreter:type-definitions/shared";
import type {
  AnonymousTypeReferenceType,
  StoredType,
  Type,
  TypeReferenceType
} from "unwritten:interpreter:type-definitions/types";


export type EntityOfKind<Kind extends StoredEntityKind> = Extract<StoredEntity, { kind: Kind; }>;

export type ResolvedType = Exclude<Type, AnonymousTypeReferenceType | TypeReferenceType>;


export function getEntity(model: Model, id: SymbolId): StoredEntity;
export function getEntity<Kind extends StoredEntityKind>(model: Model, id: SymbolId, kind: Kind): EntityOfKind<Kind>;
export function getEntity(model: Model, id: SymbolId, kind?: StoredEntityKind): StoredEntity {

  const entity = model.entities[id] as StoredEntity | undefined;

  assert(entity, `Entity ${id} is not part of the model`);
  assert(kind === undefined || entity.kind === kind, `Entity ${id} is a ${entity.kind}, not a ${kind}`);

  return entity;

}


export function getEntities<Kind extends StoredEntityKind>(model: Model, ids: readonly SymbolId[], kind: Kind): EntityOfKind<Kind>[] {
  return ids.map(id => getEntity(model, id, kind));
}


export function getStoredType(model: Model, typeId: TypeId): StoredType {

  const storedType = model.types[typeId] as StoredType | undefined;

  assert(storedType, `Type ${typeId} is not part of the model`);

  return storedType;

}


export function resolveType(model: Model, type: Type): ResolvedType {
  return type.kind === TypeKind.TypeReference || type.kind === TypeKind.AnonymousTypeReference
    ? getStoredType(model, type.typeId)
    : type;
}
