import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// The scenery's bounds are tuning values: each is defined once, and nothing else (a leg's module, a test) re-declares it.
const dirs = ['src/ui', 'test/ui'].map((d) => new URL(`../../${d}/`, import.meta.url));
const files = dirs.flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => readFileSync(new URL(f, d), 'utf8')));
const declarations = (name) => files.flatMap((s) => s.match(new RegExp(`const \\w*${name}\\s*=`, 'g')) ?? []).length;

test('BAKE_OPS_MAX is declared once, whatever the leg', () => assert.equal(declarations('BAKE_OPS_MAX'), 1));
test('SCENERY_MIN is declared once, whatever the leg', () => assert.equal(declarations('SCENERY_MIN'), 1));
