// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { LocalizedText, LocalizedModelText } from "@com.mgmtp.a12.utils/utils-localization";

/**
 * Returns `true` when at least one label entry has non-empty text.
 */
export function hasNonEmptyLabels(labels: LocalizedModelText | null | undefined): boolean {
	if (!labels || !Array.isArray(labels)) {
		return false;
	}

	return labels.some((entry) => entry.text.length > 0);
}

/**
 * Validates that a value is a valid localized model text entry.
 *
 * A valid entry is an array of `{ locale: string, text: string }` objects.
 */
function isLocalizedTextEntry(item: unknown): item is LocalizedText {
	if (item === null || typeof item !== "object" || Array.isArray(item)) {
		return false;
	}

	return typeof Reflect.get(item, "locale") === "string" && typeof Reflect.get(item, "text") === "string";
}

export function isValidLocalizedModelText(value: unknown): value is LocalizedModelText {
	if (!Array.isArray(value)) {
		return false;
	}

	return value.every(isLocalizedTextEntry);
}
