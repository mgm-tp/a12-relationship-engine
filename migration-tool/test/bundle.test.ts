// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as ChildProcess from "node:child_process";
import * as Fs from "node:fs";
import * as Path from "node:path";

import { test, expect } from "vitest";

import packageJson from "../package.json" with { type: "json" };

test("contains an executable bin file that responds to --help", () => {
	const bin = packageJson.bin;
	const rootDir = Path.join(import.meta.dirname, "..");
	const executablePath = Path.join(rootDir, Object.values(bin)[0]);

	expect(Object.keys(bin)).toHaveLength(1);
	expect(Fs.lstatSync(executablePath).isFile()).toBe(true);
	Fs.accessSync(executablePath, Fs.constants.X_OK);
	expect(ChildProcess.execSync(`${executablePath} --help`).toString()).toContain("Usage");
}, 10000);
