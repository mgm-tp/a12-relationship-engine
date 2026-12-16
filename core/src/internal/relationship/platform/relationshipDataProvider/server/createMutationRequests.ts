// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import type { RelationshipJsonRpc2request } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { RequestSelectorMap } from "../../../../server-connectors/request-selector-map.js";
import type { Relationship as RelationshipClientApi } from "../../../relationship.js";

/* @internal */
export function createMutationRequests(
	mutations: RelationshipClientApi.Mutation[],
	activityId: string,
	state: object,
	requestSelectorMap: RequestSelectorMap
): LinkChangedRequest[] {
	/**
	 * In generation 1 only upperLimit is validated. When upperLimit = 1 and the user replaces a link,
	 * the ADD_LINK operation shouldn't be performed before the DELETE_LINK operations. Otherwise the server
	 * will return an "upperLimit reached" exception when performing the first operation.
	 *
	 * In further generations of the relationships feature this should be fixed on the server.
	 */
	return mutations
		.flatMap((m): LinkChangedRequest[] => {
			switch (m.mutationState) {
				case "added":
					return m.link.document
						? [
								requestSelectorMap.addLink({
									activityId,
									id: m.link.linkRef.id,
									linkRef: m.link.linkRef,
									linkDocument: m.link.document.relationship as object | undefined
								})(state)
							]
						: [];

				case "existing":
					return m.modified
						? [
								requestSelectorMap.modifyLink({
									activityId,
									id: m.link.linkRef.id,
									linkRef: m.link.linkRef,
									linkDocument: m.link.document.relationship as object | undefined
								})(state)
							]
						: [];

				case "removed":
					return [
						requestSelectorMap.deleteLink({
							activityId,
							id: m.link.linkRef.id,
							linkRef: m.link.linkRef
						})(state)
					];

				case "withdrawn":
				case undefined:
					return [];
			}
		})
		.sort(byMethod);
}

/* @internal */
export type LinkChangedRequest =
	| RelationshipJsonRpc2request.DeleteLinkJsonRpc2request
	| RelationshipJsonRpc2request.ModifyLinkJsonRpc2request
	| RelationshipJsonRpc2request.AddLinkJsonRpc2request;

const ORDER: Record<LinkChangedRequest["method"], number> = {
	DELETE_LINK: 1,
	ADD_LINK: 2,
	MODIFY_LINK: 3
};

function byMethod(req1: LinkChangedRequest, req2: LinkChangedRequest): number {
	return ORDER[req1.method] - ORDER[req2.method];
}
