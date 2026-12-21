// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/data-provider
 * @experimental
 */

import { type DgChangeLogSlice, type DgSlice } from "../../../documentGraph/core/index.js";
import { addDocument, addLink } from "../../../documentGraph/core/reducers.js";

/**
 * @internal
 *
 * Extends the given document graph and change log with a new (empty) document
 * and a link to that new document.
 *
 * The given targetDocRef parameter specifies the internal reference to the new
 * document in the DG and the "right" side of the link to the new document.
 */
export function dgForNewEntity(
	parentData: DgSlice & DgChangeLogSlice,
	documentModelName: string,
	relationshipModel: string,
	sourceDocRef: string,
	sourceRole: string,
	targetDocRef: string,
	targetRole: string
): DgSlice & DgChangeLogSlice {
	const newDocument = {
		document: {},
		documentModelName,
		elementRef: targetDocRef
	};
	const newLink = {
		linkDescriptor: {
			relationshipModel: relationshipModel,
			entities: [
				{
					docRef: sourceDocRef,
					role: sourceRole
				},
				{
					docRef: targetDocRef,
					role: targetRole
				}
			]
		}
	};

	return addLink(addDocument(parentData, newDocument), newLink);
}
