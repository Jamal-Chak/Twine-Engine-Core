import fs from "fs";
import path from "path";

export type LicenseTier = "FREE" | "PRO";

export class LicenseManager {
    private static LICENSE_FILE = ".twine-license";

    static getTier(projectRoot: string): LicenseTier {
        const licensePath = path.join(projectRoot, this.LICENSE_FILE);

        if (!fs.existsSync(licensePath)) {
            return "FREE";
        }

        try {
            const content = fs.readFileSync(licensePath, "utf-8").trim();
            // Simple verification for this implementation:
            // In a real app, this would be a signed JWT or a call to an auth server.
            if (content === "TWINE-PRO-LICENSE-KEY-2026") {
                return "PRO";
            }
        } catch (e) {
            console.error("❌ Error reading license file:", e);
        }

        return "FREE";
    }

    static isPro(projectRoot: string): boolean {
        return this.getTier(projectRoot) === "PRO";
    }
}
