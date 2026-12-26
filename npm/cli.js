#!/usr/bin/env node
// Starts the binary for this computer. The Publish workflow puts one for each system into bin/.
import { spawnSync } from 'node:child_process';

const binary = `${import.meta.dirname}/bin/${process.platform}-${process.arch}/templates`;
const { error, status } = spawnSync(binary, process.argv.slice(2), { stdio: 'inherit' });
if (error) {
  throw error;
}
process.exitCode = status ?? 1;
