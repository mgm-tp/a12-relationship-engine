// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * Utility helpers to serialize and deserialize relationship instance identifiers, formatted as
 * `${uiModelName}__${componentName}` (the format produced by `initDataHolders`).
 * @internal
 */
export interface ParsedInstanceId {
	readonly uiModelName: string;
	readonly componentName: string;
}

const DELIMITER = "__"; // single source of truth for the delimiter
const NESTED_COMPONENT_SUFFIX = "EditModal";

/**
 * Serializes UI model name and component name into an instance id string.
 * Performs minimal validation (no delimiter present in inputs) to keep parsing unambiguous.
 * @internal
 */
export function serializeInstanceId(uiModelName: string, componentName: string): string {
	if (uiModelName.includes(DELIMITER)) {
		throw new Error(`uiModelName must not contain '${DELIMITER}': ${uiModelName}`);
	}

	if (componentName.includes(DELIMITER)) {
		throw new Error(`componentName must not contain '${DELIMITER}': ${componentName}`);
	}

	return `${uiModelName}${DELIMITER}${componentName}`;
}

/**
 * Parses an instance id string back into its parts.
 * Returns undefined if the format doesn't match expected pattern.
 * @internal
 */
export function parseInstanceId(instanceId: string): ParsedInstanceId | undefined {
	const parts = instanceId.split(DELIMITER);

	if (parts.length !== 2 || parts[0].length === 0 || parts[1].length === 0) {
		return undefined;
	}

	return { uiModelName: parts[0], componentName: parts[1] };
}

/**
 * Type guard to check if a given instance id matches the expected pattern.
 * @internal
 */
export function isInstanceId(instanceId: string): boolean {
	return parseInstanceId(instanceId) !== undefined;
}

/** Nested edit-dialog instance id, `${uiModelName}__${hostComponentName}EditModal`. @internal */
export function serializeNestedInstanceId(parentInstanceId: string): string {
	const parsed = parseInstanceId(parentInstanceId);

	if (!parsed) {
		throw new Error(`parentInstanceId is not a valid instance id: ${parentInstanceId}`);
	}

	return serializeInstanceId(parsed.uiModelName, `${parsed.componentName}${NESTED_COMPONENT_SUFFIX}`);
}

/** @internal */
export function isNestedInstanceId(instanceId: string): boolean {
	const parsed = parseInstanceId(instanceId);

	return parsed !== undefined && parsed.componentName.endsWith(NESTED_COMPONENT_SUFFIX);
}
