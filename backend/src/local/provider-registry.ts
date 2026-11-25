import { open } from 'node:fs/promises';
import { join } from 'node:path';

type Provider = 'openai' | 'typesafe';
type Role = 'classification' | 'generation';
export type RemoteSettings = { enabled: boolean; model: string; apiKey: string };
export type DecisionSettings = {
  externalTextAllowed: boolean;
  typesafe?: RemoteSettings;
  openai?: RemoteSettings;
  invalid?: boolean;
};
export type ProviderSettings = {
  decisions: DecisionSettings;
  generation: DecisionSettings;
  configuration: {
    source: 'absent' | 'registry' | 'legacy' | 'invalid';
    schemaVersion: 1 | 2 | null;
    issue?: 'invalid_configuration' | 'ambiguous_configuration';
  };
};
const providers: Provider[] = ['openai', 'typesafe'];
const roles: Role[] = ['classification', 'generation'];
const disabled = (): DecisionSettings => ({ externalTextAllowed: false });
const invalid = (
  issue: 'invalid_configuration' | 'ambiguous_configuration' = 'invalid_configuration',
): ProviderSettings => ({
  decisions: { ...disabled(), invalid: true },
  generation: { ...disabled(), invalid: true },
  configuration: { source: 'invalid', schemaVersion: null, issue },
});
const fail = (): never => {
  throw Error('invalid_configuration');
};
const object = (v: unknown): v is Record<string, any> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
function keys(
  v: unknown,
  allowed: string[],
  required: string[] = [],
): asserts v is Record<string, any> {
  if (
    !object(v) ||
    Object.keys(v).some((k) => !allowed.includes(k)) ||
    required.some((k) => !Object.hasOwn(v, k))
  )
    fail();
}
const keyValid = (v: unknown) =>
  typeof v === 'string' && v.length <= 512 && v.length > 0 && /^[!-~]+$/u.test(v);
export const pinnedProviderModel = (id: Provider, model: string) =>
  id === 'openai' ? model === 'gpt-6-luna' : /^jev-\d+\.\d+(?:\.\d+)?$/u.test(model);
async function read(path: string): Promise<{ exists: boolean; data?: unknown; invalid?: boolean }> {
  let handle;
  try {
    handle = await open(path, 'r');
    const info = await handle.stat();
    if (!info.isFile() || info.size > 16000) return { exists: true, invalid: true };
    const parts: Buffer[] = [];
    let length = 0;
    for (;;) {
      const buffer = Buffer.alloc(Math.min(4096, 16001 - length));
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, null);
      if (!bytesRead) break;
      length += bytesRead;
      if (length > 16000) return { exists: true, invalid: true };
      parts.push(buffer.subarray(0, bytesRead));
    }
    return { exists: true, data: JSON.parse(Buffer.concat(parts).toString('utf8')) };
  } catch (e: any) {
    return e.code === 'ENOENT' ? { exists: false } : { exists: true, invalid: true };
  } finally {
    await handle?.close();
  }
}
function legacy(data: unknown): DecisionSettings {
  keys(
    data,
    ['schemaVersion', 'externalTextAllowed', 'openai', 'typesafe'],
    ['schemaVersion', 'externalTextAllowed'],
  );
  if (data.schemaVersion !== 1 || typeof data.externalTextAllowed !== 'boolean') fail();
  const settings: DecisionSettings = { externalTextAllowed: data.externalTextAllowed };
  for (const id of providers) {
    if (!Object.hasOwn(data, id)) continue;
    const row = data[id];
    keys(row, ['enabled', 'model', 'apiKey'], ['enabled', 'model', 'apiKey']);
    if (
      typeof row.enabled !== 'boolean' ||
      typeof row.model !== 'string' ||
      row.model.length > 100 ||
      typeof row.apiKey !== 'string' ||
      (row.apiKey !== '' && !keyValid(row.apiKey)) ||
      (row.enabled && !keyValid(row.apiKey))
    )
      fail();
    settings[id] = { enabled: row.enabled, model: row.model, apiKey: row.apiKey };
  }
  return settings;
}
function registry(data: unknown): ProviderSettings {
  keys(data, ['schemaVersion', 'credentials', 'roles'], ['schemaVersion', 'credentials', 'roles']);
  if (data.schemaVersion !== 2) fail();
  keys(data.roles, roles);
  if (!object(data.credentials) || Object.keys(data.credentials).length > 2) fail();
  const credentials = new Map<string, { provider: Provider; apiKey: string }>(),
    seen = new Set<Provider>();
  for (const [ref, row] of Object.entries(data.credentials)) {
    if (!/^[a-z][a-z0-9_-]{0,47}$/u.test(ref)) fail();
    keys(row, ['provider', 'apiKey'], ['provider', 'apiKey']);
    if (!providers.includes(row.provider) || seen.has(row.provider) || !keyValid(row.apiKey))
      fail();
    credentials.set(ref, { provider: row.provider, apiKey: row.apiKey });
    seen.add(row.provider);
  }
  const output: ProviderSettings = {
    decisions: disabled(),
    generation: disabled(),
    configuration: { source: 'registry', schemaVersion: 2 },
  };
  for (const id of roles) {
    const role = data.roles[id];
    if (role === undefined) continue;
    keys(role, ['externalTextAllowed', 'providers']);
    if (role.externalTextAllowed !== undefined && typeof role.externalTextAllowed !== 'boolean')
      fail();
    const settings: DecisionSettings = { externalTextAllowed: role.externalTextAllowed ?? false };
    if (role.providers !== undefined) {
      keys(role.providers, id === 'generation' ? ['openai'] : providers);
      for (const [provider, row] of Object.entries(role.providers)) {
        keys(row, ['credentialRef', 'model', 'enabled'], ['credentialRef', 'model']);
        const credential = credentials.get(row.credentialRef);
        if (!credential) throw Error('invalid_configuration');
        if (
          typeof row.credentialRef !== 'string' ||
          credential.provider !== provider ||
          typeof row.model !== 'string' ||
          !pinnedProviderModel(provider as Provider, row.model) ||
          (row.enabled !== undefined && typeof row.enabled !== 'boolean')
        )
          fail();
        settings[provider as Provider] = {
          enabled: row.enabled ?? false,
          model: row.model,
          apiKey: credential.apiKey,
        };
      }
    }
    output[id === 'classification' ? 'decisions' : 'generation'] = settings;
  }
  return output;
}
// Explicit file loaders remain available; startup uses one coherent directory snapshot below.
export async function loadProviderRole(path: string, role: Role): Promise<DecisionSettings> {
  const value = await read(path);
  if (!value.exists) return disabled();
  if (value.invalid) return { ...disabled(), invalid: true };
  try {
    return object(value.data) && value.data.schemaVersion === 2
      ? registry(value.data)[role === 'classification' ? 'decisions' : 'generation']
      : legacy(value.data);
  } catch {
    return { ...disabled(), invalid: true };
  }
}
export async function loadProviderSettings(directory = '/run/hpi-auth'): Promise<ProviderSettings> {
  const [current, decisions, generation] = await Promise.all([
    read(join(directory, 'provider-registry.json')),
    read(join(directory, 'decision-providers.json')),
    read(join(directory, 'generation-providers.json')),
  ]);
  if (current.exists && (decisions.exists || generation.exists))
    return invalid('ambiguous_configuration');
  if (current.exists) {
    if (current.invalid) return invalid();
    try {
      return registry(current.data);
    } catch {
      return invalid();
    }
  }
  if (!decisions.exists && !generation.exists)
    return {
      decisions: disabled(),
      generation: disabled(),
      configuration: { source: 'absent', schemaVersion: null },
    };
  if (decisions.invalid || generation.invalid) return invalid();
  try {
    const d = decisions.exists ? legacy(decisions.data) : disabled(),
      g = generation.exists ? legacy(generation.data) : disabled();
    for (const id of providers) {
      if (d[id]?.apiKey && g[id]?.apiKey && d[id]!.apiKey !== g[id]!.apiKey)
        return invalid('ambiguous_configuration');
    }
    return { decisions: d, generation: g, configuration: { source: 'legacy', schemaVersion: 1 } };
  } catch {
    return invalid();
  }
}
// Safe operational projection. Never serialize the full settings object to logs or APIs.
export function providerConfigurationSummary(settings: ProviderSettings) {
  return {
    ...settings.configuration,
    roles: {
      classification: {
        externalTextAllowed: settings.decisions.externalTextAllowed,
        providers: providers.map((id) => ({
          id,
          configured: !!settings.decisions[id]?.apiKey,
          enabled: settings.decisions[id]?.enabled ?? false,
          model:
            settings.decisions[id] && pinnedProviderModel(id, settings.decisions[id]!.model)
              ? settings.decisions[id]!.model
              : null,
        })),
      },
      generation: {
        externalTextAllowed: settings.generation.externalTextAllowed,
        providers: [
          {
            id: 'openai',
            configured: !!settings.generation.openai?.apiKey,
            enabled: settings.generation.openai?.enabled ?? false,
            model:
              settings.generation.openai &&
              pinnedProviderModel('openai', settings.generation.openai.model)
                ? settings.generation.openai.model
                : null,
          },
        ],
      },
    },
  };
}
