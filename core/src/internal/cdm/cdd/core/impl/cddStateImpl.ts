// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */
import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { type DeepReadonly, type DocRef, type DocumentGraph } from "../../../../documentGraph/core/index.js";

import { toCdd } from "../adapter/toCdd.js";
import { type CddState, type PartialCddState } from "../cddState.js";

/** @internal */
export function reduceCddState(
	dg: DeepReadonly<DocumentGraph>,
	newChangeCounter?: number,
	prev?: CddState,
	updated?: PartialCddState
): CddState {
	const prevCddChangeCounter = prev?.cachedCdd?.snapshotChangeCounter;
	if (prevCddChangeCounter === newChangeCounter && prev !== undefined) {
		return prev;
	}
	const mergedPartialCddState: PartialCddState = {
		// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
		...prev!, // either prev or updated is defined
		...updated
	};
	const { rootDocRef, cdm, selectedLinkId } = mergedPartialCddState;
	const cdd = toCdd(dg, rootDocRef, cdm.content?.modelRoot, selectedLinkId);
	return {
		...mergedPartialCddState,
		cachedCdd: {
			cdd,
			snapshotChangeCounter: newChangeCounter
		}
	};
}

/** @internal */
export function newCddState(rootDocRef: DocRef, cdm: DocumentModel, selectedLinkId?: string): PartialCddState {
	return {
		rootDocRef,
		cdm,
		pendingUsages: [],
		selectedLinkId,
		preProcessed: false
	};
}
