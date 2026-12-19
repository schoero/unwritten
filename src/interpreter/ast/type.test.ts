import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { getEntities, getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";

import type { Model } from "unwritten:interpreter:type-definitions/model";
import type { TypeId } from "unwritten:interpreter:type-definitions/shared";
import type { Type } from "unwritten:interpreter:type-definitions/types";


// Follows a property through the types it refers to, until the types repeat, stop having the property or get truncated.
function followProperty(model: Model, type: Type, propertyName: string): Type[] {

  const path: Type[] = [];
  const visitedTypeIds = new Set<TypeId>();

  for(let current: Type | undefined = type; current;){

    path.push(current);

    if(current.kind !== TypeKind.TypeReference && current.kind !== TypeKind.AnonymousTypeReference){
      break;
    }

    if(visitedTypeIds.has(current.typeId)){
      break;
    }

    visitedTypeIds.add(current.typeId);

    const resolvedType = resolveType(model, current);

    if(!("properties" in resolvedType)){
      break;
    }

    current = getEntities(model, resolvedType.properties, EntityKind.Property)
      .find(property => property.name === propertyName)
      ?.type;

  }

  return path;

}


scope("Interpreter", "Type", () => {

  {

    const testFileContent = ts`
      export class Box<T> {
        public next = new Box<Box<T>>();
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Box")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);
    const [next] = getEntities(model, exportedClass.properties, EntityKind.Property);

    it("should truncate inferred types that recursion keeps instantiating anew", () => {
      const path = followProperty(model, next.type, "next");
      expect(path.map(type => type.kind)).toStrictEqual([
        TypeKind.TypeReference,
        TypeKind.TypeReference,
        TypeKind.TypeReference,
        TypeKind.Truncated
      ]);
      const truncatedType = path.at(-1)!;
      assert(truncatedType.kind === TypeKind.Truncated);
      expect(truncatedType.name).toBe("Box");
      expect(truncatedType.target).toBe(exportedClass.symbolId);
    });

  }

  {

    const testFileContent = ts`
      export interface Node<T> {
        next: Node<Node<T>>;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Node")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);
    const [next] = getEntities(model, exportedInterface.properties, EntityKind.Property);

    it("should truncate written types that recursion keeps instantiating anew", () => {
      const path = followProperty(model, next.type, "next");
      expect(path.map(type => type.kind)).toStrictEqual([
        TypeKind.TypeReference,
        TypeKind.TypeReference,
        TypeKind.TypeReference,
        TypeKind.Truncated
      ]);
      const truncatedType = path.at(-1)!;
      assert(truncatedType.kind === TypeKind.Truncated);
      expect(truncatedType.name).toBe("Node");
      expect(truncatedType.target).toBe(exportedInterface.symbolId);
    });

  }

  {

    const testFileContent = ts`
      type Grow<T> = T extends any ? { next: Grow<T[]>; } : never;
      export interface Holder {
        grow: Grow<string>;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Holder")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);
    const [grow] = getEntities(model, exportedInterface.properties, EntityKind.Property);

    it("should truncate type aliases that recursion keeps instantiating anew", () => {
      const path = followProperty(model, grow.type, "next");
      expect(path.map(type => type.kind)).toStrictEqual([
        TypeKind.TypeReference,
        TypeKind.AnonymousTypeReference,
        TypeKind.AnonymousTypeReference,
        TypeKind.Truncated
      ]);
    });

  }

  {

    const testFileContent = ts`
      export interface Box<T> {
        value: T;
      }
      export interface Holder {
        box: Box<Box<Box<Box<string>>>>;
        single: Box<string>;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Holder")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);
    const [box, single] = getEntities(model, exportedInterface.properties, EntityKind.Property);

    it("should not truncate nested types that are written out", () => {
      const path = followProperty(model, box.type, "value");
      expect(path.map(type => resolveType(model, type).kind)).toStrictEqual([
        TypeKind.Object,
        TypeKind.Object,
        TypeKind.Object,
        TypeKind.Object,
        TypeKind.String
      ]);
    });

    it("should type the members of instantiated types with the type arguments", () => {
      const [boxType, valueType] = followProperty(model, single.type, "value");
      assert(boxType.kind === TypeKind.TypeReference);
      expect(boxType.name).toBe("Box");
      expect(valueType.kind).toBe(TypeKind.String);
    });

  }

  {

    const length = 1000;

    const interfaces = Array.from({ length }, (_, index) => `export interface Link${index} { next: Link${index + 1}; }`).join("\n");

    const testFileContent = ts`
      ${interfaces}
      export interface Link${length} { value: string; }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Link0")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);

    it("should interpret long chains of references without growing the stack", () => {
      const path = followProperty(model, getEntity(model, exportedInterface.properties[0], EntityKind.Property).type, "next");
      expect(path).toHaveLength(length);
      expect(resolveType(model, path.at(-1)!).kind).toBe(TypeKind.Interface);
    });

  }

});
