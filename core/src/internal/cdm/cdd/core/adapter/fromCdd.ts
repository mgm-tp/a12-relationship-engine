// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */
import { type GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { LINK_ID, T_DOC_REF } from "../../../cdmCommons/cddTechnical.js";

import { type CddState } from "../cddState.js";

/**
 * @internal
 */
export interface DocumentGraphReferences {
	linkIds: string[];
	docRefs: string[];
}

/**
 * @internal
 */
export function fromCdd(cddState: CddState): DocumentGraphReferences {
	const linkIds = new Set<string>();
	const docRefs = new Set<string>();

	findLinksAndDocsInGroupInstance(cddState.cachedCdd?.cdd as GroupInstance);

	return {
		linkIds: [...linkIds],
		docRefs: [...docRefs]
	};

	function findLinksAndDocsInGroupInstance(
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		currentObject: any
	): void {
		if (!currentObject || typeof currentObject !== "object") {
			return;
		}
		for (const [key, value] of Object.entries(currentObject)) {
			if (key === T_DOC_REF) {
				docRefs.add(value as string);
			} else if (key === LINK_ID) {
				linkIds.add(value as string);
			} else if (typeof value !== "object") {
				// ignore primitive types since they can only be field instance values
				continue;
			} else {
				if (Array.isArray(value)) {
					// this must be a repeatable group or some other array
					for (const item of value) {
						findLinksAndDocsInGroupInstance(item);
					}
				} else {
					findLinksAndDocsInGroupInstance(value);
				}
			}
		}
	}
}
