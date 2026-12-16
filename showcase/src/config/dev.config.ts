// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * Application configuration for development.
 *
 * Configures configuration and services.
 */
import { Settings, ConsoleLoggingStrategy } from "@com.mgmtp.a12.utils/utils-logging";

Settings.LogStrategy = new ConsoleLoggingStrategy(console, "log");
