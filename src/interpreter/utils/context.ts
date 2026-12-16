import type { Program } from "typescript";

import type { CompleteConfig } from "unwritten:type-definitions/config";
import type {
  DefaultBrowserContext,
  DefaultContext,
  DefaultNodeContext,
  InterpreterBrowserContext,
  InterpreterContext,
  InterpreterNodeContext
} from "unwritten:type-definitions/context";


export function createContext(defaultContext: DefaultNodeContext, program: Program, config: CompleteConfig): InterpreterNodeContext;
export function createContext(defaultContext: DefaultBrowserContext, program: Program, config: CompleteConfig): InterpreterBrowserContext;
export function createContext(defaultContext: DefaultContext, program: Program, config: CompleteConfig): InterpreterContext {
  return {
    checker: program.getTypeChecker(),
    config,
    model: {
      entities: {},
      sourceFiles: [],
      types: {}
    },
    pending: {
      entities: new Set(),
      types: new Set()
    },
    program,
    queue: [],
    ...defaultContext
  };
}
