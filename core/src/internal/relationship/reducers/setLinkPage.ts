// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import type { RelationshipActions } from "../actions.js";
import type { Relationship } from "../relationship.js";

/** @internal */
export function handleSetLinkPage(
	dataHolder: Activity.DataHolder<Relationship.LinkInstance>,
	payload: RelationshipActions.Commands.SetPagePayload
): Activity.DataHolder<Relationship.LinkInstance> {
	const { pageNumber, limit, offset } = payload;

	const linkInstance = dataHolder.data;

	if (!linkInstance) {
		throw new Error(`dataholder with descriptor ${dataHolder.descriptor} has no data!`);
	}

	const updatedLinkInstance: Relationship.LinkInstance = {
		...linkInstance,
		linkQuery: {
			...linkInstance.linkQuery,
			page: {
				...linkInstance.linkQuery.page,
				limit: limit ?? linkInstance.linkQuery.page.limit,
				offset: offset ?? linkInstance.linkQuery.page.offset
			}
		},
		linkPagination: {
			...linkInstance.linkPagination,
			pageNumber: pageNumber ?? linkInstance.linkPagination.pageNumber
		}
	};

	return {
		...dataHolder,
		data: updatedLinkInstance
	};
}
