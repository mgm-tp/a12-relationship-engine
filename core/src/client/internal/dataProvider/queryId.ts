// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

const INVALID_CHARS = /[^a-zA-Z0-9._-]/g;

function sanitize(segment: string): string {
	return segment.replace(INVALID_CHARS, "_");
}

/**
 * Builds a deterministic query ID for use inside a batched RPC.
 * Uniqueness is required only within a single RPC payload.
 */
export function buildQueryId(
	relationshipModel: string,
	targetRole: string,
	componentType: string,
	suffix?: string
): string {
	const base = `${sanitize(relationshipModel)}_${sanitize(targetRole)}_${sanitize(componentType)}`;

	return suffix ? `${base}_${sanitize(suffix)}` : base;
}
