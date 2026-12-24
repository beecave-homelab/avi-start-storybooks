'use strict';

const path = require('node:path');
const { execFileSync } = require('node:child_process');

module.exports = function loadWordClips(root) {
  const script = path.join(__dirname, 'validate_audio_assets.py');
  return JSON.parse(execFileSync('python3', [script, path.basename(root), '--bundle'], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  }));
};
