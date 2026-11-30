// Lets `node --test` load the app's TypeScript modules, which import each other
// without file extensions (bundler style). Node strips the types itself.
import { register } from 'node:module';

register('data:text/javascript,' + encodeURIComponent(`
  export async function resolve(specifier, context, next) {
    try {
      return await next(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.') && !/\\.[cm]?[jt]sx?$/.test(specifier)) {
        return next(specifier + '.ts', context);
      }
      throw error;
    }
  }
`));
