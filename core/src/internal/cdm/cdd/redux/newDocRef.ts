// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */

import { NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";

let docCounter = 0;

/** @internal */
export function newDocRef(baseName: string): string {
	return `${baseName}_NEW_${++docCounter}`;
}

export function isNewDocRef(docRef: string): boolean {
	return docRef.includes("_NEW_") || docRef.includes(NEW_INSTANCE_IDENTIFIER);
}

/** @internal */
export function resetDocRefCounterForTesting(): void {
	docCounter = 0;
}
