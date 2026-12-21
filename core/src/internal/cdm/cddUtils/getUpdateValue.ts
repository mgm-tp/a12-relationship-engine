// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type FieldInstanceValue, type GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

/**
 * Determines the value to be written into a dg document.
 *
 * If the value is a defined {@link GroupInstance}, an empty GroupInstance is
 * returned, since the children will be written individually.
 *
 * Otherwise, the given, probably undefined value is just returned.
 *
 * @internal
 */
export function getUpdateValue(
	type: "Group" | "Field" | undefined,
	value: GroupInstance | FieldInstanceValue | undefined
): GroupInstance | FieldInstanceValue | undefined {
	return type === "Group" && value ? ({} as GroupInstance) : value;
}
