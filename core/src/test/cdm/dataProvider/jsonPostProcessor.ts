// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// const dateFormat = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const dateFormat = /^\d{4}-\d{2}-\d{2}/;

function reviver(key: any, value: any) {
	if (typeof value === "string" && dateFormat.test(value)) {
		return new Date(value);
	}

	return value;
}

export function jsonPostProcess<T>(input: T): T {
	return JSON.parse(JSON.stringify(input), reviver);
}
