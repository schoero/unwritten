import type { DiscoveryChain } from "unwritten:interpreter:type-definitions/build";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function enqueueBuild(ctx: InterpreterContext, build: (ctx: InterpreterContext) => void, chain: DiscoveryChain | undefined = ctx.chain): void {
  ctx.queue.push({ build, chain });
}

// Each build gets its own context, so the discovery chain belongs to the build and not to the shared context.
export function drainBuildQueue(ctx: InterpreterContext): void {
  for(let index = 0; index < ctx.queue.length; index++){
    const { build, chain } = ctx.queue[index];
    build({ ...ctx, chain });
  }
  ctx.queue.length = 0;
}
