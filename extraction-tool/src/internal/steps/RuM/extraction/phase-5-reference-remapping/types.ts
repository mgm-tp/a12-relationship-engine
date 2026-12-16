// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { RelationshipUiModel } from "../../relationship-ui-model.js";

/**
 * The result of remapping overview model references in a FinalRuM.
 *
 * Has the same shape as FinalRuM but with all overview model references
 * remapped via cloneMap / multiContextRemap.
 */
export interface RemappedRuM {
	/** The RelationshipUiModel with remapped overview references. */
	readonly model: RelationshipUiModel;
	/** ID of the form element this binding is attached to. */
	readonly elementId: string;
	/** The form model ID this belongs to. */
	readonly formModelId: string;
}

/** @internal Options controlling single-reference remapping behavior. */
export interface RemapSingleRefOptions {
	readonly skipCloneMap?: boolean;
	readonly allowImplicitRelationshipClone?: boolean;
}
