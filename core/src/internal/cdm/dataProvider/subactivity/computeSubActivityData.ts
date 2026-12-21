// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/data-provider
 * @experimental
 */

import { type DgChangeLogSlice, type DgSlice } from "../../../documentGraph/core/index.js";

import { dgForNewEntity } from "./dg-for-new-entity.js";

/** @internal */
export interface NewLinkDescriptorSpecs {
	readonly relationshipModel: string;
	readonly sourceDocRef: string;
	readonly sourceRole: string;
	readonly targetDocRef: string;
	readonly targetModel: string;
	readonly targetRole: string;
}

/**
 * @internal
 *
 * Computes the data that the sub activity of a CDM activity is initialized
 * with.
 *
 * If the sub activity is used to edit an already existing entity, the parent
 * data (document graph and change log) are simply copied into the sub activity.
 *
 * If the sub activity is used to create and link a new entity, the parent
 * data is extended with a new document and a link to that new document and then
 * copied into the sub activity.
 *
 * At this point, it is unknown whether or not the sub activity will again use
 * a CDM. That is why the CDD cannot be initialized here.
 *
 * Note: The parent activity data is only modified when the sub activity is
 * saved.
 */
export function computeSubActivityData(
	parentData: DgSlice & DgChangeLogSlice,
	addition?: NewLinkDescriptorSpecs
): DgSlice & DgChangeLogSlice {
	return addition
		? dgForNewEntity(
				parentData,
				addition.targetModel,
				addition.relationshipModel,
				addition.sourceDocRef,
				addition.sourceRole,
				addition.targetDocRef,
				addition.targetRole
			)
		: parentData;
}
