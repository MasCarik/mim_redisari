import registry from '../../guru-references.json' with {type: 'json'};
import {createHandler} from './handler.js';
// Keep gateway JWT verification enabled; handler additionally verifies user + DB membership.
Deno.serve(createHandler({env: (name: string) => Deno.env.get(name), registry,
  diagnostic: (metadata: Record<string, unknown>) => console.warn(JSON.stringify(metadata))}));
