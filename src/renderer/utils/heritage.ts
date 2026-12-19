import { EntityKind } from "unwritten:interpreter/enums/entity";
import { isInterfaceType, isObjectType } from "unwritten:typeguards/types";
import { getEntities, getEntity, resolveType } from "unwritten:utils/model";

import type {
  ClassEntity,
  ConstructorEntity,
  InterfaceEntity,
  MergedInterfaceEntity,
  PropertyEntity,
  SignatureEntity
} from "unwritten:interpreter:type-definitions/entities";
import type { Name } from "unwritten:interpreter:type-definitions/jsdoc";
import type { Model } from "unwritten:interpreter:type-definitions/model";
import type { SymbolId } from "unwritten:interpreter:type-definitions/shared";
import type { ObjectLikeTypes, Type } from "unwritten:interpreter:type-definitions/types";
import type { EntityOfKind } from "unwritten:utils/model";


const classMemberKinds = {
  accessors: EntityKind.Accessor,
  events: EntityKind.Property,
  methods: EntityKind.Method,
  properties: EntityKind.Property
} as const;

type ClassMemberKey = keyof typeof classMemberKinds;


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


export function extendClassEntityMembersWithHeritage<Key extends ClassMemberKey>(model: Model, classEntity: ClassEntity, key: Key): EntityOfKind<typeof classMemberKinds[Key]>[] {
  const kind = classMemberKinds[key];
  return mergeByName(
    getEntities(model, getHeritageMemberIds(model, classEntity, key), kind),
    getEntities(model, classEntity[key], kind),
    key
  );
}


export function extendInterfaceEntityPropertiesWithHeritage(model: Model, interfaceEntity: InterfaceEntity | MergedInterfaceEntity, key: "events" | "properties" = "properties"): PropertyEntity[] {

  const fromHeritages = interfaceEntity.heritage?.flatMap(heritage => {
    const instanceType = getInterfaceType(model, heritage.instanceType);
    return instanceType ? getEntities(model, instanceType[key], EntityKind.Property) : [];
  }) ?? [];

  return mergeByName(
    fromHeritages,
    getEntities(model, interfaceEntity[key], EntityKind.Property),
    key
  );

}

type SignatureKey =
  | "callSignatures"
  | "constructSignatures"
  | "getterSignatures"
  | "methodSignatures"
  | "setterSignatures";

export function extendInterfaceEntitySignaturesWithHeritage(model: Model, interfaceEntity: InterfaceEntity | MergedInterfaceEntity, key: SignatureKey): SignatureEntity[] {

  const fromHeritages = interfaceEntity.heritage?.reduce<{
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

  const groupedSignatures = interfaceEntity[key].reduce<{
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
      return getEntities(model, objectType.accessors, EntityKind.Accessor)
        .flatMap(accessor => accessor.getter ? [[accessor.name, accessor.getter.signatures]] : []);
    case "setterSignatures":
      return getEntities(model, objectType.accessors, EntityKind.Accessor)
        .flatMap(accessor => accessor.setter ? [[accessor.name, accessor.setter.signatures]] : []);
  }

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
