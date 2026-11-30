#!/bin/bash
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

rm -rf "$ROOT/dist"
NODE_ENV=production npx vite build --outDir "$ROOT/dist" --emptyOutDir

# 托管目录里混入 .DS_Store 会被当成可访问文件
find "$ROOT/dist" -name .DS_Store -delete

# 需求文档：由 dist/index.html 生成 dist/doc.html，并输出 dist/spec/
node "$ROOT/docs/live-spec/build.mjs"

echo "Build complete"
echo "  dist → $ROOT/dist"
