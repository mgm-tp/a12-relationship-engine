// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */
import type { DocumentModel, GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { DocRef, RelshPath, DeepReadonly, LoadingState } from "../../../documentGraph/core/index.js";

/**
 * State shape of CDD
 *
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface CddState {
	/** Entry document of the CDD. */
	readonly rootDocRef: DocRef;

	/**
	 * The CDM is an object reference (snapshot) from the model slice It is
	 * also kept here so that the reducer can access it. This is OK because
	 * models never change.
	 */
	readonly cdm: DocumentModel;

	/**
	 * The computed CDD. It is stored here because a caching selector cannot
	 * be provided in a simple way. This is because that selector is used inside
	 * other selectors.
	 */
	readonly cachedCdd?: CachedCdd;

	/**
	 * Paths in the CDD that are not loaded (yet).
	 */
	readonly pendingUsages: PendingCddRelshUsages[];
	/**
	 * The link id of the selected item from the table list.
	 * Use to load correct link when duplicated allowed is enabled.
	 */
	readonly selectedLinkId?: string;

	/**
	 * Indicates whether the initial full pre-processing (validation + computation) has already been executed for the cdd state.
	 * Also prevents subsequent pre-processing to be called again unnecessarily.
	 */
	readonly preProcessed?: boolean;
}

/**
 * CDD metadata, i.e. CddState without the actual CDD.
 *
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export type PartialCddState = Omit<CddState, "cachedCdd">;

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface CachedCdd {
	readonly cdd: DeepReadonly<GroupInstance>;
	readonly snapshotChangeCounter?: number; //  cdd corresponds to changeLog/Dg with given changeCounter
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface PendingCddRelshUsages {
	readonly key: { relshName: string; targetDocRef: DocRef };

	readonly relshUsages: PendingRelshUsage[]; // track loading states for all usages of  <relsh, target>
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface PendingRelshUsage {
	readonly relshPath: RelshPath;
	readonly loadingState: Exclude<LoadingState, "loaded" | "error">;
}
