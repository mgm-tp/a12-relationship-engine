// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import type { RelationshipActions } from "../actions.js";
import { PaginationUtils } from "../paginationUtils.js";
import type { Relationship } from "../relationship.js";

/** @internal */
export function handleSetLinks(
	dataHolder: Activity.DataHolder<Relationship.LinkInstance>,
	payload: RelationshipActions.Commands.SetLinksPayload
): Activity.DataHolder<Relationship.LinkInstance> {
	const linkInstance = dataHolder.data;

	if (!linkInstance) {
		throw new Error(`dataholder with descriptor ${dataHolder.descriptor} has no data!`);
	}

	const { links: payloadLinks, activityId, instanceId, ...restPayload } = payload;

	const { list: updatedLinks, ...updatedPagination } = PaginationUtils.reducePaginationList(
		{ ...linkInstance.linkPagination, list: linkInstance.links },
		{ ...restPayload, list: payloadLinks }
	);

	const updatedLinkInstance: Relationship.LinkInstance = {
		...linkInstance,
		linkQuery: {
			...linkInstance.linkQuery,
			page: {
				...linkInstance.linkQuery.page,
				offset: undefined,
				limit: undefined
			}
		},
		linkPagination: {
			...linkInstance.linkPagination,
			...updatedPagination
		},
		links: updatedLinks
	};

	return {
		...dataHolder,
		data: updatedLinkInstance,
		loadingState: "loaded",
		busy: false
	};
}
