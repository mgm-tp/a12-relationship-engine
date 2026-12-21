// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import {
	type EntityInstancePath,
	type FieldInstanceValue,
	type GroupInstance
} from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

/**
 * Instance of a Group or Field represented by its path and value
 * @internal
 */
export interface EntityInstance {
	readonly path: EntityInstancePath;
	readonly value: GroupInstance | FieldInstanceValue | undefined;
}
