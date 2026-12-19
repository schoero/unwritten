import {
  isAliasedSymbol,
  isExportSpecifierSymbol,
  isImportClauseSymbol,
  isImportSpecifierSymbol
} from "unwritten:interpreter/typeguards/symbols";
import { assert } from "unwritten:utils:general";

import type { Declaration, Program, Symbol } from "typescript";

import type { InterpreterContext } from "unwritten:type-definitions/context";


export function getEntryFileSymbolsFromProgram(ctx: InterpreterContext, program: Program) {

  const rootFileNames = program.getRootFileNames();
  const entryFiles = rootFileNames.map(rootFileName => program.getSourceFile(rootFileName));

  entryFiles.forEach((entryFile, index) => assert(entryFile, `Entry file ${rootFileNames[index]} not found.`));

  const entryFileSymbols = entryFiles.map(entryFile => ctx.checker.getSymbolAtLocation(entryFile!));

  entryFileSymbols.forEach((entryFileSymbol, index) => assert(entryFileSymbol, `Entry file symbol ${rootFileNames[index]} not found.`));

  return entryFileSymbols as Symbol[];

}


export function getSymbolByDeclaration(ctx: InterpreterContext, declaration: Declaration): Symbol | undefined {
  // @ts-expect-error - Internal API
  return declaration.symbol ?? ctx.checker.getSymbolAtLocation(declaration);
}

export function isSymbolUnresolved(ctx: InterpreterContext, symbol: Symbol) {
  return symbol.declarations === undefined || symbol.declarations.length === 0;
}

export function isLibrarySymbol(ctx: InterpreterContext, symbol: Symbol): boolean {
  const declarations = symbol.declarations ?? [];
  return declarations.length > 0 && declarations.every(declaration => {
    const sourceFile = declaration.getSourceFile();
    return ctx.program.isSourceFileDefaultLibrary(sourceFile) ||
      ctx.program.isSourceFileFromExternalLibrary(sourceFile);
  });
}

export function resolveSymbolInCaseOfImport(ctx: InterpreterContext, symbol: Symbol): Symbol {
  if(!isAliasedSymbol(ctx, symbol)){
    return symbol;
  }

  if(!isExportSpecifierSymbol(ctx, symbol) &&
    !isImportSpecifierSymbol(ctx, symbol) &&
    !isImportClauseSymbol(ctx, symbol)){
    return symbol;
  }

  return ctx.checker.getAliasedSymbol(symbol);
}
