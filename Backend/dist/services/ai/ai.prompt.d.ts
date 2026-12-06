import type { userData } from "../../types/user.js";
export declare const detectEmergency: (text: string) => boolean;
export declare const buildSystemPrompt: (user: Pick<userData, "onboardingType" | "lmpDate"> | null, isEmergency: boolean) => string;
//# sourceMappingURL=ai.prompt.d.ts.map