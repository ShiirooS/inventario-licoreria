import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** @type {import('next').NextConfig} */
export default {
  // Only for the image: tracing needs node_modules inside the workspace root, which a git worktree lacks.
  output: process.env.NEXT_STANDALONE === 'true' ? 'standalone' : undefined,
  outputFileTracingRoot: workspaceRoot,
  experimental: { externalDir: true },
  eslint: { ignoreDuringBuilds: true },
};
