// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * This config contains the bindings, which need
 * to be executed once for all tests
 */
import "./mocks/config.js";

import { Settings } from "@com.mgmtp.a12.utils/utils-logging/lib/Settings.js";
import { ConsoleLoggingStrategy } from "@com.mgmtp.a12.utils/utils-logging";

const logStrategy = new ConsoleLoggingStrategy(console);
logStrategy.digest = function (...params: any[]) {
	// do nothing
};
// Silence all logger for all tests
Settings.LogStrategy = logStrategy;
