// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * Error thrown when a legacy binding conversion fails and the extraction
 * pipeline must surface the malformed binding instead of silently stubbing it.
 */
export class BindingConversionError extends Error {
	constructor(
		readonly formModelId: string,
		readonly bindingElementId: string,
		readonly relationshipName: string | undefined,
		options?: { cause?: unknown }
	) {
		super(
			`Cannot convert legacy binding "${bindingElementId}" from form model "${formModelId}"${
				relationshipName !== undefined ? ` (relationship: ${relationshipName})` : ""
			}.`,
			options
		);
		this.name = "BindingConversionError";
	}
}
