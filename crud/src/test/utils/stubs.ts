// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi } from "vitest";

/**
 * Stubs the error console.
 * This can be useful when testing thrown errors.
 */
export function stubConsoleErrors() {
	vi.spyOn(console, "error").mockReturnValue(undefined);
}
