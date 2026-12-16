// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DecorationStep } from "./types.js";

/**
 * The required Phase 4 decoration sub-step order.
 */
export const DECORATION_STEP_ORDER: DecorationStep[] = [
	"pageSize",
	"rowActions",
	"rowActivation",
	"overviewLabels",
	"defaultLabels"
];

/**
 * The label ordering invariant is the critical constraint:
 * overviewLabels must run before defaultLabels.
 */
const LABEL_ORDER_INDEX: Record<string, number> = {
	overviewLabels: 0,
	defaultLabels: 1
};

/** Names of the label steps for error messages. */
const LABEL_STEP_NAMES: Record<string, string> = {
	overviewLabels: "overviewLabels (d)",
	defaultLabels: "defaultLabels (f)"
};

/**
 * Validates the ordering invariant between overviewLabels and defaultLabels.
 *
 * Explicit pane labels must be set before default fallback labels.
 * Other steps (pageSize, rowActions, rowActivation) are not subject to this check.
 *
 * @param steps - The ordered list of decoration steps to validate.
 * @returns true if the ordering invariant is satisfied.
 */
export function validateDecorationOrder(steps: DecorationStep[]): boolean {
	const relevantSteps = steps.filter((s) => s in LABEL_ORDER_INDEX);
	let lastIndex = -1;

	for (const step of relevantSteps) {
		const currentIndex = LABEL_ORDER_INDEX[step];

		if (currentIndex < lastIndex) {
			return false;
		}

		lastIndex = currentIndex;
	}

	return true;
}

/**
 * Enforces the ordering invariant by throwing if the sequence is invalid.
 *
 * @param steps - The ordered list of decoration steps to validate.
 * @throws Error if the label steps are out of order.
 */
export function enforceDecorationOrder(steps: DecorationStep[]): void {
	if (!validateDecorationOrder(steps)) {
		// Find the offending pair to produce a descriptive message
		const relevantSteps = steps.filter((s) => s in LABEL_ORDER_INDEX);
		let lastIndex = -1;
		let lastStep = "";

		for (const step of relevantSteps) {
			const currentIndex = LABEL_ORDER_INDEX[step];

			if (currentIndex < lastIndex) {
				throw new Error(
					`Decoration step ordering violation: ${LABEL_STEP_NAMES[step]} must not run before ${LABEL_STEP_NAMES[lastStep]}`
				);
			}

			lastIndex = currentIndex;
			lastStep = step;
		}
	}
}

/**
 * Returns the required decoration step order.
 *
 * Use this in the orchestrator to define the execution sequence.
 *
 * @returns The ordered list of decoration steps.
 */
export function getDecorationStepOrder(): DecorationStep[] {
	return DECORATION_STEP_ORDER;
}
