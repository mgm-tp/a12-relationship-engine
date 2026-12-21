// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import Path from "node:path";
import Process from "node:process";
import ChildProcess from "node:child_process";

const isWindows = Process.platform === "win32";

const gradlewPath = Path.resolve(import.meta.dirname, isWindows ? "gradlew.bat" : "gradlew");

const child = ChildProcess.spawn(process.env.CI ? "gradle" : gradlewPath, Process.argv.slice(2), {
	stdio: "inherit",
	shell: isWindows
});
child.on("error", (error) => {
	// eslint-disable-next-line no-console
	console.error("Failed to start Gradle wrapper:", error);
	Process.exit(1);
});
