import { z } from "zod";
import {
  channel,
  extractionSchema,
  validateExtraction,
  type State,
} from "./domain.js";
/** Standard envelope. Connectors must verify provider signatures before normalizing. */
export const incomingEnvelope = z
  .object({
    schemaVersion: z.literal("1"),
    channel,
    externalId: z.string().min(1),
    threadId: z.string().min(1),
    requestId: z.string().min(1),
    receivedAt: z.iso.datetime({ offset: true }),
    text: z.string().max(50000),
    attachments: z.array(
      z.object({
        sha256: z.string().regex(/^[a-f0-9]{64}$/),
        name: z.string(),
        mime: z.string(),
      }),
    ),
  })
  .strict();
export type IncomingEnvelope = z.infer<typeof incomingEnvelope>;
export interface ChannelAdapter {
  readonly channel: IncomingEnvelope["channel"];
  verify(raw: Uint8Array, headers: Record<string, string>): Promise<boolean>;
  normalize(raw: unknown): Promise<IncomingEnvelope[]>;
}
export interface ExtractionAdapter {
  readonly provider: string;
  readonly model: string;
  propose(input: {
    sourceId: string;
    text: string;
    items: { id: string; code: string; description: string }[];
  }): Promise<unknown>;
}
/** No networking here. An authorized adapter can be injected later. Never executes tools. */
export async function proposeValidated(
  adapter: ExtractionAdapter,
  s: State,
  sourceId: string,
) {
  const source = s.messages.find((m) => m.id === sourceId);
  if (!source) throw new Error("Fuente inexistente");
  const request = s.requests.find((r) => r.id === source.requestId)!;
  const output = await adapter.propose({
    sourceId,
    text: source.text,
    items: s.items
      .filter((i) => request.itemIds.includes(i.id))
      .map(({ id, code, description }) => ({ id, code, description })),
  });
  return {
    provider: adapter.provider,
    model: adapter.model,
    schemaVersion: "1",
    proposal: validateExtraction(s, extractionSchema.parse(output)),
    applied: false,
  };
}
