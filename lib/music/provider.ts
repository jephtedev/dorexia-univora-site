import "server-only";
import type { MusicBrief } from "@/lib/music/brief";

/**
 * Server-only provider contract. Implementations must keep provider credentials
 * on the server and return private task identifiers, never public provider URLs.
 */
export interface MusicProvider {
  readonly id: string;
  estimateCost(brief: MusicBrief): Promise<{ amount: number; currency: string }>;
  submit(brief: MusicBrief, approval: { userId: string; approvedMaxAmount: number; currency: string }): Promise<{
    providerTaskId: string;
    status: "queued" | "processing";
  }>;
}

/**
 * No provider is activated by default. A concrete adapter may be registered
 * here only after explicit product, privacy, quota and billing approval.
 */
export function getMusicProvider(): MusicProvider | null {
  return null;
}
