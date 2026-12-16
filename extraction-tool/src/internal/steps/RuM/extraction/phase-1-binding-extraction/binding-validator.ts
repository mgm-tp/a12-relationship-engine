// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { isBindingModel } from "../model-accessors/type-guards.js";

/**
 * Validates whether an unknown value is a valid UIConfigurationBinding
 * with all required fields present and components properly structured.
 *
 * Builds on the base `isBindingModel` type guard, adding per-component
 * validation that each entry has `name` and `models` fields.
 *
 * @param value - The raw value to validate (typically parsed from the
 *                `bindingConfiguration` annotation JSON).
 * @returns `true` if the value is a valid UIConfigurationBinding.
 */
export function isUiConfigurationBinding(value: unknown): boolean {
	if (!isBindingModel(value)) {
		return false;
	}

	const components: readonly unknown[] = value.details.components;

	for (const component of components) {
		if (!isValidComponentEntry(component)) {
			return false;
		}
	}

	return true;
}

function isValidComponentEntry(
	component: unknown
): component is { readonly name: string; readonly models: readonly unknown[] } {
	if (typeof component !== "object" || component === null) {
		return false;
	}

	if (!("name" in component) || typeof component.name !== "string" || component.name.length === 0) {
		return false;
	}

	if (!("models" in component) || !Array.isArray(component.models) || component.models.length === 0) {
		return false;
	}

	return true;
}
