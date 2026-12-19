import { assert } from "unwritten:utils/general";

import type { SourceFileEntity } from "unwritten:interpreter:type-definitions/entities";
import type { Name } from "unwritten:interpreter:type-definitions/jsdoc";
import type { DeclarationId, SymbolId } from "unwritten:interpreter:type-definitions/shared";
import type { FilePath } from "unwritten:type-definitions/platform";

import type { MarkupRenderContext } from "../types-definitions/markup";


export type AnchorTargetId =
  | `anonymous:${number}`
  | `declaration:${number}`
  | SymbolId;

export interface AnchorLink {
  displayName: Name;
  id: AnchorTargetId;
  name: Name;
}

export interface AnchorTarget {
  ids: AnchorTargetId[];
  name: Name;
}

export type AnchorID = string;

export type SourceFile = {
  _anonymousCount: number;
  /** The anchor under which each id was registered first, so that lookups don't scan every anchor. */
  anchorIds: Map<AnchorTargetId, AnchorID>;
  dst: FilePath;
  id: SymbolId;
  links: Map<AnchorID, AnchorTargetId[][]>;
  name: Name;
  src: string;
};

export type LinkRegistry = SourceFile[];

export function getDeclarationAnchorTargetId(declarationId: DeclarationId): AnchorTargetId {
  return `declaration:${declarationId}`;
}

function getAnonymousAnchorTargetId(ctx: MarkupRenderContext): AnchorTargetId {
  return `anonymous:${ctx.currentFile._anonymousCount++}`;
}

function isAnonymousAnchorTargetId(id: AnchorTargetId): boolean {
  return typeof id === "string" && id.startsWith("anonymous:");
}

export function registerAnchor(ctx: MarkupRenderContext, name: Name, id: AnchorTargetId | AnchorTargetId[]): AnchorTarget {

  const anchorId = convertTextToAnchorId(name);
  const ids = Array.isArray(id) ? id : [id];

  if(!ctx.currentFile.links.has(anchorId)){
    ctx.currentFile.links.set(anchorId, []);
  }

  if(
    !ctx.currentFile.links.get(anchorId)!
      .some(storedIds => storedIds.every(storedId => ids.includes(storedId)))
  ){
    ctx.currentFile.links.get(anchorId)!.push(ids);
    indexAnchorIds(ctx.currentFile, anchorId, ids);
  }

  return { ids, name };

}

export function unregisterAnchor(ctx: MarkupRenderContext, id: AnchorTargetId | AnchorTargetId[], name?: Name): void {

  const ids = Array.isArray(id) ? id : [id];
  const anchor = findRegisteredAnchorData(ctx, id, name);

  if(anchor === undefined){
    return;
  }

  const anchors = anchor.sourceFile.links.get(anchor.anchorId)!;

  const newIds = anchors[anchor.index]
    .filter(storedId => !ids.includes(storedId));

  if(newIds.length === 0){
    void anchors.splice(anchor.index, 1);
  } else {
    anchors[anchor.index] = newIds;
  }

  if(anchors.length === 0){
    void anchor.sourceFile.links.delete(anchor.anchorId);
  }

  ids.forEach(removedId => updateAnchorIdIndex(anchor.sourceFile, removedId));

}

export function registerAnonymousAnchor(ctx: MarkupRenderContext, name: Name): AnchorTarget {

  const anchorId = convertTextToAnchorId(name);

  if(!ctx.currentFile.links.has(anchorId)){
    ctx.currentFile.links.set(anchorId, []);
  }

  const id = getAnonymousAnchorTargetId(ctx);
  const ids = [id];

  ctx.currentFile.links.get(anchorId)!.push(ids);
  indexAnchorIds(ctx.currentFile, anchorId, ids);

  return { ids, name };

}

export function getAnchorLink(ctx: MarkupRenderContext, id: AnchorTargetId | AnchorTargetId[], name?: Name): string | undefined {

  const { relative } = ctx.dependencies.path;

  const ids = Array.isArray(id) ? id : [id];

  const anchor = findRegisteredAnchorData(ctx, ids, name);

  if(anchor === undefined){
    return;
  }

  const relativeDirectory = ctx.currentFile.id !== anchor.sourceFile.id
    ? relative(ctx.currentFile.dst, anchor.sourceFile.dst)
    : "";

  return `${relativeDirectory}#${anchor.anchorId}${anchor.index === 0 ? "" : `-${anchor.index}`}`;

}

export function getAnchorId(ctx: MarkupRenderContext, id: AnchorTargetId | AnchorTargetId[], name?: Name): string | undefined {

  const ids = Array.isArray(id) ? id : [id];

  const anchor = findRegisteredAnchorData(ctx, ids, name);

  if(anchor === undefined){
    return;
  }

  return `${anchor.anchorId}${anchor.index === 0 ? "" : `-${anchor.index}`}`;

}

export function convertTextToAnchorId(text: string): AnchorID {
  let link = text.toLowerCase();
  link = link.replace(/&(?:[A-Za-z]+|#\d+|#x[\dA-Fa-f]+);/g, "");
  link = link.replace(/[^\s\w-]/gi, "");
  link = link.replace(/[^\s_-\da-z]/gi, "");
  link = link.replace(/\s/g, "-");
  return link;
}

export function hasAnchor(input: any): input is AnchorTarget {
  return typeof input === "object" &&
    "ids" in input &&
    "name" in input;
}

export function isAnchor(input: any): input is AnchorTarget {
  return hasAnchor(input) &&
    Object.keys(input).length === 2;
}

export function createCurrentSourceFile(ctx: MarkupRenderContext, sourceFileEntity: SourceFileEntity, destination: FilePath): void {

  const index = ctx.links.findIndex(sourceFile => sourceFile.id === sourceFileEntity.symbolId);

  const sourceFile: SourceFile = {
    _anonymousCount: 0,
    anchorIds: new Map(),
    dst: destination,
    id: sourceFileEntity.symbolId,
    links: new Map(),
    name: sourceFileEntity.name,
    src: sourceFileEntity.path
  };

  if(index === -1){
    ctx.links = [...ctx.links, sourceFile];
  } else {
    ctx.links[index] = sourceFile;
  }

}

export function setCurrentSourceFile(ctx: MarkupRenderContext, sourceFileEntity: SourceFileEntity): void {

  const index = ctx.links.findIndex(sourceFile => sourceFile.id === sourceFileEntity.symbolId);

  assert(index !== -1, `Source file ${sourceFileEntity.path} is not registered`);

  ctx.currentFile = ctx.links.at(index)!;

}

function indexAnchorIds(sourceFile: SourceFile, anchorId: AnchorID, ids: AnchorTargetId[]): void {
  ids
    .filter(id => !sourceFile.anchorIds.has(id))
    .forEach(id => sourceFile.anchorIds.set(id, anchorId));
}

function updateAnchorIdIndex(sourceFile: SourceFile, id: AnchorTargetId): void {

  sourceFile.anchorIds.delete(id);

  for(const [anchorId, anchors] of sourceFile.links.entries()){
    if(anchors.some(storedIds => storedIds.includes(id))){
      sourceFile.anchorIds.set(id, anchorId);
      return;
    }
  }

}

// Anchors in the current file come first, so that a link stays in the file when an entity is documented in several files.
// An entity can also have several sections in one file, like a member that two classes inherit. The name picks the section, because the ids are the same in each.
function findRegisteredAnchorData(ctx: MarkupRenderContext, id: AnchorTargetId | AnchorTargetId[], name?: Name): undefined | { anchorId: AnchorID; index: number; sourceFile: SourceFile; } {

  const ids = Array.isArray(id) ? id : [id];
  const namedAnchorId = name === undefined ? undefined : convertTextToAnchorId(name);

  const fromCurrentSourceFile = ids.some(isAnonymousAnchorTargetId);

  const sourceFiles = fromCurrentSourceFile
    ? [ctx.currentFile]
    : [ctx.currentFile, ...ctx.links.filter(sourceFile => sourceFile.id !== ctx.currentFile.id)];

  for(const sourceFile of sourceFiles){

    if(namedAnchorId !== undefined){

      const index = sourceFile.links.get(namedAnchorId)?.findIndex(storedIds => storedIds.some(storedId => ids.includes(storedId))) ?? -1;

      if(index !== -1){
        return { anchorId: namedAnchorId, index, sourceFile };
      }

    }

    for(const id of ids){

      const anchorId = sourceFile.anchorIds.get(id);

      if(anchorId === undefined){
        continue;
      }

      const index = sourceFile.links.get(anchorId)!.findIndex(storedIds => storedIds.includes(id));

      return { anchorId, index, sourceFile };

    }
  }

}
