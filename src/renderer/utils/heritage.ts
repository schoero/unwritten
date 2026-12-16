import { EntityKind } from "unwritten:interpreter/enums/entity";
import { isInterfaceType, isObjectType } from "unwritten:typeguards/types";
import { getEntities, getEntity, resolveType } from "unwritten:utils/model";

import type {
  AccessorEntity,
  ClassEntity,
  ConstructorEntity,
  InterfaceEntity,
  MergedInterfaceEntity,
  MethodEntity,
  PropertyEntity,
  SignatureEntity
} from "unwritten:interpreter:type-definitions/entities";
import type { Name } from "unwritten:interpreter:type-definitions/jsdoc";
import type { Model } from "unwritten:interpreter:type-definitions/model";
import type { SymbolId } from "unwritten:interpreter:type-definitions/shared";
import type { ObjectLikeTypes, Type } from "unwritten:interpreter:type-definitions/types";


type ClassMemberKey = "accessors" | "events" | "methods" | "properties";


export function extendClassEntityConstructorsWithHeritage(model: Model, classEntity: ClassEntity): ConstructorEntity | undefined {

  if(classEntity.ctor){
    return getEntity(model, classEntity.ctor, EntityKind.Constructor);
  }

  const staticType = classEntity.heritage && resolveType(model, classEntity.heritage.staticType);

  if(!staticType || !isObjectType(staticType)){
    return;
  }

  // Implicit construct signatures have no declaration, so there is no constructor to document.
  const declaredSignature = staticType.constructSignatures.find(signature => signature.symbolId !== undefined);

  if(declaredSignature?.symbolId === undefined){
    return;
  }

  return {
    kind: EntityKind.Constructor,
    name: declaredSignature.name,
    signatures: staticType.constructSignatures,
    symbolId: declaredSignature.symbolId
  };

}


export function extendClassEntityPropertiesWithHeritage(model: Model, classEntity: ClassEntity, key: "events" | "properties"): PropertyEntity[] {
  return mergeByName(
    getEntities(model, getHeritageMemberIds(model, classEntity, key), EntityKind.Property),
    getEntities(model, classEntity[key], EntityKind.Property),
    key
  );
}


export function extendClassEntityMethodsWithHeritage(model: Model, classEntity: ClassEntity): MethodEntity[] {
  return mergeByName(
    getEntities(model, getHeritageMemberIds(model, classEntity, "methods"), EntityKind.Method),
    getEntities(model, classEntity.methods, EntityKind.Method),
    "methods"
  );
}


export function extendClassEntityAccessorsWithHeritage(model: Model, classEntity: ClassEntity): AccessorEntity[] {
  return mergeByName(
    getEntities(model, getHeritageMemberIds(model, classEntity, "accessors"), EntityKind.Accessor),
    getEntities(model, classEntity.accessors, EntityKind.Accessor),
    "accessors"
  );
}


export function extendInterfaceEntityPropertiesWithHeritage(model: Model, interfaceEntity: InterfaceEntity | MergedInterfaceEntity, key: "events" | "properties" = "properties"): PropertyEntity[] {

  const fromHeritages = interfaceEntity.heritage?.flatMap(heritage => {
    const instanceType = getInterfaceType(model, heritage.instanceType);
    return instanceType ? getEntities(model, instanceType[key], EntityKind.Property) : [];
  }) ?? [];

  const properties = getEntities(model, interfaceEntity[key], EntityKind.Property);

  const byName = new Map<string, PropertyEntity>();

  for(const property of [...fromHeritages, ...properties]){
    byName.set(property.name, property);
  }

  return [...byName.values()];

}

type SignatureKey =
  | "callSignatures"
  | "constructSignatures"
  | "getterSignatures"
  | "methodSignatures"
  | "setterSignatures";

export function extendInterfaceEntitySignaturesWithHeritage(model: Model, interfaceEntity: InterfaceEntity | MergedInterfaceEntity, key: SignatureKey): SignatureEntity[] {

  const fromHeritages = interfaceEntity.heritage?.reduceRight<{
    [name: string]: SignatureEntity[];
  }>((result, heritage) => {

    const instanceType = getInterfaceType(model, heritage.instanceType);

    if(!instanceType){
      return result;
    }

    getInheritedSignatures(model, instanceType, key).forEach(
      ([name, signatures]) => {
        result[name ?? key] ??= [];
        result[name ?? key].push(...signatures);
      }
    );

    return result;

  }, Object.create(null));

  const groupedSignatures = interfaceEntity[key].reduceRight<{
    [name: string]: SignatureEntity[];
  }>((result, signatureEntity) => {
    result[signatureEntity.name ?? key] ??= [];
    result[signatureEntity.name ?? key].push(signatureEntity);
    return result;
  }, Object.create(null));

  return Object.values({
    ...fromHeritages,
    ...groupedSignatures
  }).flat();

}


function getInterfaceType(model: Model, type: Type) {
  const resolvedType = resolveType(model, type);
  return isInterfaceType(resolvedType) ? resolvedType : undefined;
}


// An interface type holds the inherited members as entities, an interface declaration holds them as signatures.
function getInheritedSignatures(model: Model, objectType: ObjectLikeTypes, key: SignatureKey): [name: string | undefined, signatures: SignatureEntity[]][] {

  switch (key){
    case "callSignatures":
      return objectType.callSignatures.map(signature => [signature.name, [signature]]);
    case "constructSignatures":
      return objectType.constructSignatures.map(signature => [signature.name, [signature]]);
    case "methodSignatures":
      return getEntities(model, objectType.methods, EntityKind.Method)
        .map(method => [method.name, method.signatures]);
    case "getterSignatures":
      return getAccessors(model, objectType.accessors)
        .flatMap(accessor => accessor.getter ? [[accessor.name, accessor.getter.signatures]] : []);
    case "setterSignatures":
      return getAccessors(model, objectType.accessors)
        .flatMap(accessor => accessor.setter ? [[accessor.name, accessor.setter.signatures]] : []);
  }

}


function getAccessors(model: Model, ids: SymbolId[]): AccessorEntity[] {
  return getEntities(model, ids, EntityKind.Accessor);
}


function getHeritageMemberIds(model: Model, classEntity: ClassEntity, key: ClassMemberKey): SymbolId[] {

  const instanceType = classEntity.heritage && resolveType(model, classEntity.heritage.instanceType);
  const staticType = classEntity.heritage && resolveType(model, classEntity.heritage.staticType);

  return [
    ...instanceType && isObjectType(instanceType) ? instanceType[key] : [],
    ...staticType && isObjectType(staticType) ? staticType[key] : []
  ];

}


function mergeByName<Entity extends { name?: Name; }>(inheritedEntities: Entity[], ownEntities: Entity[], fallbackName: string): Entity[] {

  const byName = new Map<string, Entity>();

  for(const entity of [...inheritedEntities, ...ownEntities]){
    byName.set(entity.name ?? fallbackName, entity);
  }

  return [...byName.values()];

}
