import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';

const pkg = JSON.parse(
    readFileSync(new URL('./package.json', import.meta.url), 'utf8')
);

// Commit the bundle was built from, stamped into the footer. Short sha,
// plus "-dirty" when the tree has uncommitted changes. DECODER_GIT_SHA
// wins so builds outside a git checkout can still stamp a real sha.
function gitSha(): string {
    const override = process.env.DECODER_GIT_SHA?.trim();
    if (override) {
        return override;
    }
    const git = (args: string) =>
        execSync(`git ${args}`, { stdio: ['ignore', 'pipe', 'ignore'] })
            .toString()
            .trim();
    try {
        const sha = git('rev-parse --short HEAD');
        if (!sha) {
            return 'unknown';
        }
        return git('status --porcelain') ? `${sha}-dirty` : sha;
    } catch {
        return 'unknown';
    }
}

const emitArgusVersion: PluginOption = {
    name: 'emit-argus-version',
    apply: 'build',
    generateBundle() {
        const rawSha = gitSha().replace(/-dirty$/, '');
        const manifest: Record<string, string> = {
            app: pkg.name,
            repo: `ZeusLN/${pkg.name}`,
            ref: `v${pkg.version}`
        };
        if (/^[0-9a-f]{7,40}$/i.test(rawSha)) {
            manifest.commit = rawSha;
        }
        this.emitFile({
            type: 'asset',
            fileName: 'argus-version.json',
            source: JSON.stringify(manifest) + '\n'
        });
    }
};

export default defineConfig({
    plugins: [react(), emitArgusVersion],
    define: {
        __APP_VERSION__: JSON.stringify(pkg.version),
        __GIT_SHA__: JSON.stringify(gitSha())
    }
});
