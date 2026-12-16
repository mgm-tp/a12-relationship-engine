// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type * as TypeMoq from "typemoq";

/**
 * Turns a mock into a "thenable" to ensure promises get resolved correctly
 * (see https://github.com/florinn/typemoq/issues/66)
 */
export function thenable<T>(mock: TypeMoq.IMock<T>): void {
	// eslint-disable-next-line @typescript-eslint/no-invalid-void-type
	mock.setup((x) => (x as T & { then: void }).then).returns(() => undefined);
}
